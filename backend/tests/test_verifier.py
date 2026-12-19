from pathlib import Path
import unittest
from unittest.mock import patch

from backend.app import verifier
from contracts.schemas import PlanStep, RunResult, StepDraft, Variant, VerifiedStep

EXAMPLES = Path(__file__).resolve().parents[2] / "contracts" / "examples"


class VerifierTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.draft = StepDraft.model_validate_json((EXAMPLES / "draft.json").read_bytes())
        self.spec = PlanStep.model_validate(self.draft.model_dump())
        self.runner = patch.object(verifier, "run_batch").start()
        self.addCleanup(patch.stopall)
        self.outputs("[1, 2]", "[1, 2]", "[2]", "None")

    def outputs(self, *values):
        self.runner.return_value = [RunResult(ok=True, stdout=v + "\n") for v in values]

    async def check(self):
        return await verifier.verify(self.spec, self.draft)

    async def test_example(self):
        reference = VerifiedStep.model_validate_json((EXAMPLES / "verified_step.json").read_bytes())
        result = await self.check()
        self.assertTrue(result.ok, result.reasons)
        self.runner.assert_awaited_once_with(
            [self.draft.code] * 2 + [v.code for v in self.draft.misconception_variants]
        )
        step = result.step
        self.assertIsInstance(step, VerifiedStep)
        self.assertEqual(step.public.model_dump(exclude={"options"}),
                         reference.public.model_dump(exclude={"options"}))
        self.assertEqual(step.secret.hint, reference.secret.hint)
        self.assertEqual(step.secret.explanation, reference.secret.explanation)
        self.assertEqual({o.id for o in step.public.options}, set(reference.secret.option_tags))
        self.assertEqual({o.text: step.secret.option_tags[o.id] for o in step.public.options},
                         {o.text: reference.secret.option_tags[o.id] for o in reference.public.options})
        self.assertIsNone(step.secret.option_tags[step.secret.correct_option])
        self.assertEqual(next(o.text for o in step.public.options
                              if o.id == step.secret.correct_option), "[1, 2]")

    async def test_mse(self):
        self.spec.concept = self.draft.concept = "mse"
        first, second = self.draft.misconception_variants
        first.tag, second.tag = "square_as_double", "mean_forgotten"
        for diff in (2, 3):
            self.draft.code = f"print(({diff} ** 2 + 0) / 2)"
            first.code = f"print(({diff} * 2 + 0) / 2)"
            second.code = f"print({diff} ** 2 + 0)"
            correct = str(diff ** 2 / 2)
            self.outputs(correct, correct, str(diff * 2 / 2), str(diff ** 2))
            result = await self.check()
            self.assertEqual(result.ok, diff == 3, result.reasons)
            if diff == 2:
                self.assertIn("square_as_double", result.reasons[0])

    async def test_plan_and_schema(self):
        for field, value in [("idx", 1), ("role", "new"), ("concept", "loops"),
                             ("difficulty", 3), ("target_misconception", "mutable_default")]:
            with self.subTest(field=field):
                draft = self.draft.model_copy(update={field: value})
                result = await verifier.verify(self.spec, draft)
                self.assertFalse(result.ok)
                self.assertIn(field, result.reasons[0])
        self.spec.target_misconception = self.draft.target_misconception = "mean_forgotten"
        self.assertFalse((await self.check()).ok)
        self.spec.target_misconception = self.draft.target_misconception = None
        variants = self.draft.misconception_variants
        variants[0].belief = " "
        self.assertFalse((await self.check()).ok)
        variants[0].belief = "Örnek"
        for tag in ("mean_forgotten", variants[1].tag):
            variants[0].tag = tag
            self.assertFalse((await self.check()).ok)
        variants.clear()
        self.assertFalse((await self.check()).ok)
        self.runner.assert_not_awaited()

    async def test_intro_card_and_target(self):
        self.spec.role = self.draft.role = "misconception"
        self.spec.target_misconception = self.draft.target_misconception = "mutable_default"
        self.spec.needs_intro = True
        self.assertFalse((await self.check()).ok)
        self.draft.intro_card = " "
        self.assertFalse((await self.check()).ok)
        self.runner.assert_not_awaited()
        self.draft.intro_card = "Listeye ekleme işlemini düşün."
        result = await self.check()
        self.assertTrue(result.ok, result.reasons)
        self.assertEqual(result.step.public.intro_card, self.draft.intro_card)
        self.assertIn("mutable_default", result.step.secret.option_tags.values())
        self.spec.needs_intro = False
        self.assertFalse((await self.check()).ok)

    async def test_ast_checks_every_variant(self):
        for code in ["import os as x", "from socket import socket", "from .math import pi",
                     "open('x')", "f = eval", "__import__('os')", "exec('')", "input()",
                     "x.__class__", "print(", "x=1\n" * 9, "x" * 601]:
            self.draft.misconception_variants[-1].code = code
            self.assertFalse((await self.check()).ok, code)
        self.runner.assert_not_awaited()
        self.draft.misconception_variants[-1].code = "import math\nprint('open') # import os"
        self.assertTrue((await self.check()).ok)

    async def test_output_constraints_and_stability(self):
        for values in [("1", "2", "3", "4"), ("a", "a", " ", "b"),
                       ("a", "a", "b", "c" * 61), ("a",)]:
            self.outputs(*values)
            self.assertFalse((await self.check()).ok)
        for failed in (RunResult(ok=False, timed_out=True), RunResult(ok=False),
                       RunResult(ok=True, truncated=True, stdout="abc")):
            self.outputs("a", "a", "b", "c")
            self.runner.return_value[-1] = failed
            self.assertFalse((await self.check()).ok)

    async def test_distinct_distractors_after_collision(self):
        # The current catalog has two tags per concept. Exercise a third only in this test.
        variants = self.draft.misconception_variants
        variants.append(Variant(tag="extra", belief="Örnek", code="print(5)"))
        self.outputs("a", "a", "[2]", "[2]", "5")
        with patch.dict(verifier._TAGS_BY_CONCEPT, {self.spec.concept: {v.tag for v in variants}}):
            result = await self.check()
        self.assertTrue(result.ok, result.reasons)
        self.assertEqual(set(result.step.secret.option_tags.values()), {None, "mutable_default", "extra"})

    async def test_duplicates_and_target(self):
        self.outputs("a", "a", "[2]", "[2]")
        self.assertFalse((await self.check()).ok)
        self.spec.target_misconception = self.draft.target_misconception = "inplace_returns_none"
        result = await self.check()
        self.assertFalse(result.ok)
        self.assertIn("mutable_default ve inplace_returns_none aynı çıktıyı verdi: [2]",
                      result.reasons[0])

    async def test_leaks(self):
        for field in ("hint", "prompt", "intro_card"):
            self.spec.needs_intro = field == "intro_card"
            old = getattr(self.draft, field)
            setattr(self.draft, field, "Sonuç [1, 2] mi?")
            self.assertFalse((await self.check()).ok)
            setattr(self.draft, field, old)
        self.spec.needs_intro = False
        self.outputs("2", "2", "4", "6")
        self.draft.prompt = "12 sayısını düşün."
        self.assertTrue((await self.check()).ok)
        self.draft.prompt = "2 sayısını düşün."
        self.assertFalse((await self.check()).ok)
