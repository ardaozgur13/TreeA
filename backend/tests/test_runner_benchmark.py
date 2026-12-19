import unittest
from unittest.mock import AsyncMock, patch

from contracts.schemas import CheckResult, VerifiedStep
from runner.benchmark import measure
from backend.tests.test_verifier import EXAMPLES


class BenchmarkTests(unittest.IsolatedAsyncioTestCase):
    async def test_only_valid_steps_are_measured(self):
        step = VerifiedStep.model_validate_json((EXAMPLES / "verified_step.json").read_bytes())
        verify = AsyncMock(return_value=CheckResult(ok=True, step=step))
        with patch("runner.benchmark.perf_counter", side_effect=[0, 0.1, 1, 1.3, 2, 2.2]):
            data = await measure(verify, repeats=3)
        self.assertEqual(data, {"codes": 4, "runs": 3, "median_ms": 200, "max_ms": 300})
        verify.return_value = CheckResult(ok=False)
        with self.assertRaises(RuntimeError):
            await measure(verify)
