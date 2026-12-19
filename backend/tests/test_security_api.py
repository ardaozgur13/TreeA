"""Public response checks. TREEWAY_SECURITY_URL opts into a real demo course."""
import json
import os
from pathlib import Path
import re
import time
import unittest
from uuid import uuid4

import httpx

from contracts import catalog, schemas

EXAMPLES = Path(__file__).resolve().parents[2] / "contracts" / "examples"
PRIVATE = {"role", "option_tags", "misconception", "score", "before", "after",
           "target_misconception", "score_delta", "reason"}
ANSWER = re.compile(r"/api/steps/[^/]+/answer")
PUBLIC = {
    "session": schemas.SessionResponse, "session_student": schemas.SessionResponse,
    "state": schemas.StateResponse, "state_generating": schemas.StateResponse,
    "state_placement": schemas.StateResponse, "hint": schemas.HintResponse,
    "answer": schemas.AnswerResponse, "answer_level_end": schemas.AnswerResponse,
    "profile": schemas.ProfileResponse, "profile_empty": schemas.ProfileResponse,
    "health": schemas.HealthResponse,
}


def example(name):
    return json.loads((EXAMPLES / (name + ".json")).read_bytes())


def check_public(value, *, answer=False):
    if isinstance(value, dict):
        for key, child in value.items():
            if key in PRIVATE or (key == "correct_option" and not answer):
                raise AssertionError(f"Yanıtta gizli alan bulundu: {key}")
            check_public(child)
    elif isinstance(value, list):
        for item in value:
            check_public(item)
    elif isinstance(value, str) and catalog.forbidden_in(value):
        # Never echo a response body, generated code or session value in test logs.
        raise AssertionError("Öğrenci metninde yasak söz bulundu.")


class PublicResponseTests(unittest.TestCase):
    def test_public_examples(self):
        for name, model in PUBLIC.items():
            with self.subTest(name=name):
                data = example(name)
                check_public(data, answer=model is schemas.AnswerResponse)
                model.model_validate(data)

    def test_nested_private_fields_and_exact_keys(self):
        for field in PRIVATE | {"correct_option"}:
            with self.subTest(field=field), self.assertRaises(AssertionError):
                check_public({"nested": [{field: None}]}, answer=True)
        with self.assertRaises(AssertionError):
            check_public({"correct_option": "1"})
        check_public({"correct_option": "2", "summary": [{"leaf_before": 2, "leaf_after": 3}]},
                     answer=True)

    def test_forbidden_text_in_nested_values(self):
        for text in [*catalog.FORBIDDEN_PHRASES, *catalog.MISCONCEPTIONS]:
            with self.assertRaisesRegex(AssertionError, "yasak söz"):
                check_public({"summary": [{"description": f"Örnek ({text})!"}]}, answer=True)
        check_public({"steps": [{"question": "Bu kod ekrana ne yazar?"}]})

    def test_student_contract(self):
        self.assertIs(example("session_student")["can_view_trace"], False)
        self.assertNotIn("student", schemas.TRACE_ROLES)
        self.assertEqual(example("error_trace_403"),
                         {"detail": "Bu bölüm yalnızca jüri ve ekip içindir."})


@unittest.skipUnless(os.getenv("TREEWAY_SECURITY_URL"), "Canlı API testi etkin değil")
class LiveResponseTests(unittest.TestCase):
    def setUp(self):
        self.client = httpx.Client(base_url=os.environ["TREEWAY_SECURITY_URL"],
                                   timeout=65, trust_env=False, follow_redirects=False)
        self.addCleanup(self.client.close)

    def request(self, method, path, expected=200, **kwargs):
        response = self.client.request(method, path, **kwargs)
        body = response.json()
        if path.split("?")[0] != "/api/trace":
            check_public(body, answer=bool(method == "POST" and ANSWER.fullmatch(path)
                                           and response.status_code == 200))
        self.assertEqual(response.status_code, expected)
        return body

    def test_student_trace(self):
        session = self.request("POST", "/api/auth/login", json={
            "username": os.environ["TREEWAY_TEST_STUDENT"],
            "password": os.environ["STUDENT_PASSWORD"],
        })
        self.assertIs(session["can_view_trace"], False)
        self.client.headers["Authorization"] = "Bearer " + session["token"]
        denial = self.request("GET", "/api/trace?since=0", expected=403)
        self.assertEqual(denial, example("error_trace_403"))

    def test_jury_course(self):
        self.request("GET", "/api/health")
        self.request("GET", "/api/me/profile", expected=401)
        session = self.request("POST", "/api/auth/demo", json={"kind": "jury"})
        self.client.headers["Authorization"] = "Bearer " + session["token"]
        profile = self.request("GET", "/api/me/profile")
        self.request("PATCH", "/api/me", json={"avatar": profile["avatar"]})
        course = self.request("POST", "/api/courses", json={
            "topic": example("state_placement")["topic"], "step_count": 2,
        })
        path = "/api/courses/" + course["course_id"]
        self.assertTrue(course["placement"])
        self.request("POST", path + "/placement", json={"answers": [
            {"item_id": item["id"], "option": None} for item in course["placement"]
        ]})
        for _ in range(2):
            deadline = time.monotonic() + 75
            while True:
                state = self.request("GET", path + "/state")
                step = next((s for s in state["steps"] if not s["answered"]), None)
                if step and step["status"] in ("ready", "fallback"):
                    break
                if time.monotonic() >= deadline:
                    self.fail("Adım zamanında hazırlanmadı.")
                time.sleep(2)
            base = "/api/steps/" + step["id"]
            self.request("POST", base + "/hint")
            answer = self.request("POST", base + "/answer",
                                  json={"option": None, "request_id": uuid4().hex})
            self.assertIn("correct_option", answer)
        self.assertTrue(answer["level_done"])
        self.request("GET", "/api/me/profile")
