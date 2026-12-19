import json
from pathlib import Path
import unittest
from unittest.mock import patch

from backend.app import verifier
from contracts.schemas import MisconceptionVariant, PlanStep, RunResult, StepDraft

EXAMPLES = Path(__file__).resolve().parents[2] / "contracts" / "examples"


class VerifierTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.spec = PlanStep(idx=0, role="new", concept_key="functions")
        self.draft = StepDraft.model_validate_json((EXAMPLES / "draft.json").read_bytes())
        self.runner = patch.object(verifier, "run_batch").start()
        self.addCleanup(patch.stopall)
        self.outputs("[1, 2]", "[1, 2]", "[2]", "None")

    def outputs(self, *values):
        self.runner.return_value = [RunResult(ok=True, stdout=v + "\n") for v in values]

    async def check(self):
        return await verifier.verify(self.spec, self.draft)

    async def test_example(self):
        reference = json.loads((EXAMPLES / "verified_step.json").read_bytes())
        result = await self.check()
        self.assertTrue(result.ok, result.reasons)
        self.runner.assert_awaited_once_with(
            [self.draft.code] * 2 + [v.code for v in self.draft.variants]
        )
        step = result.step
        self.assertEqual(step.output, "[1, 2]")
        self.assertEqual({o.text: step.option_tags[o.id] for o in step.options},
                         {o["text"]: reference["option_tags"][o["id"]]
                          for o in reference["options"]})
        self.assertIsNone(step.option_tags[step.correct_option])

    async def test_mse(self):
        self.spec.concept_key = self.draft.concept_key = "mse_loss"
        first, second = self.draft.variants
        first.tag, second.tag = "power_vs_multiply", "sum_not_mean"
        for diff in (2, 3):
            self.draft.code = f"print(({diff} ** 2 + 0) / 2)"
            first.code = f"print(({diff} * 2 + 0) / 2)"
            second.code = f"print({diff} ** 2 + 0)"
            correct = str(diff ** 2 / 2)
            self.outputs(correct, correct, str(diff * 2 / 2), str(diff ** 2))
            result = await self.check()
            self.assertEqual(result.ok, diff == 3, result.reasons)
            if diff == 2:
                self.assertIn("power_vs_multiply", result.reasons[0])

    async def test_plan_and_schema(self):
        self.spec.target_misconception = "print_vs_return"
        self.assertFalse((await self.check()).ok)
        self.spec.target_misconception = None
        self.spec.avoid_contexts = [self.draft.context]
        self.assertFalse((await self.check()).ok)
        self.spec.avoid_contexts = []
        self.draft.concept_key = "loops"
        self.assertFalse((await self.check()).ok)
        self.draft.concept_key = "functions"
        self.draft.variants[0].tag = "sum_not_mean"
        self.assertFalse((await self.check()).ok)
        self.draft.variants.clear()
        self.assertFalse((await self.check()).ok)
        self.runner.assert_not_awaited()

    async def test_ast_checks_every_variant(self):
        for code in ["import os as x", "from socket import socket", "from .math import pi",
                     "open('x')", "f = eval", "__import__('os')", "exec('')", "input()",
                     "x.__class__", "print(", "x=1\n" * 9, "x" * 601]:
            self.draft.variants[-1].code = code
            self.assertFalse((await self.check()).ok, code)
        self.runner.assert_not_awaited()
        self.draft.variants[-1].code = "import math\nprint('open') # import os"
        self.assertTrue((await self.check()).ok)

    async def test_output_constraints_and_stability(self):
        for values in [("1", "2", "3", "4"), ("a", "a", " ", "b"),
                       ("a", "a", "b", "c" * 61), ("a",)]:
            self.outputs(*values)
            self.assertFalse((await self.check()).ok)
        self.runner.return_value = [RunResult(ok=False, timed_out=True)] * 4
        self.assertFalse((await self.check()).ok)

    async def test_duplicates_and_target(self):
        self.draft.variants.append(MisconceptionVariant(tag="print_vs_return", code="print(5)"))
        self.outputs("a", "a", "[2]", "[2]", "5")
        self.assertTrue((await self.check()).ok)
        self.spec.target_misconception = "inplace_returns_none"
        result = await self.check()
        self.assertFalse(result.ok)
        self.assertIn("mutable_default ve inplace_returns_none aynı çıktıyı verdi: [2]",
                      result.reasons[0])

    async def test_leaks(self):
        for field in ("hint", "question", "opening_card"):
            old = getattr(self.draft, field)
            setattr(self.draft, field, "Sonuç [1, 2] mi?")
            self.assertFalse((await self.check()).ok)
            setattr(self.draft, field, old)
        self.outputs("2", "2", "4", "6")
        self.draft.question = "12 sayısını düşün."
        self.assertTrue((await self.check()).ok)
        self.draft.question = "2 sayısını düşün."
        self.assertFalse((await self.check()).ok)
