"""Public response checks. TREEWAY_SECURITY_URL opts into a real demo course."""
import json
import os
from pathlib import Path
import re
import time
import unittest
from uuid import uuid4

import httpx
from pydantic import TypeAdapter, ValidationError

from contracts import catalog, schemas

EXAMPLES = Path(__file__).resolve().parents[2] / "contracts" / "examples"
PRIVATE = {
    "role", "option_tags", "misconception", "score", "before", "after",
    "target_misconception", "misconception_tag", "misconception_variants",
    "score_delta", "score_changes", "reason", "secret", "belief",
}
ANSWER = re.compile(r"/api/steps/[^/]+/answer")
TRACE_DENIAL = {"detail": "Bu bölüm yalnızca jüri ve ekip içindir."}
PUBLIC = {
    "session": schemas.SessionResponse,
    "state": schemas.StateResponse,
    "answer_response": schemas.AnswerResponse,
    "profile": schemas.ProfileResponse,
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


def check_response(data, model):
    # Scan raw JSON first. Pydantic can otherwise discard unknown private fields.
    check_public(data, answer=model is schemas.AnswerResponse)
    try:
        parsed = model.model_validate(data, strict=True)
    except ValidationError:
        raise AssertionError(f"Yanıt {model.__name__} şemasına uymuyor.") from None
    check_public(parsed.model_dump(mode="json"), answer=model is schemas.AnswerResponse)
    return parsed


def check_trace(data):
    try:
        items = TypeAdapter(list[schemas.TraceItem]).validate_json(json.dumps(data), strict=True)
    except ValidationError:
        raise AssertionError("İz yanıtı TraceItem şemasına uymuyor.") from None
    for item in items:
        if item.hidden and item.payload is not None:
            raise AssertionError("Gizli izde içerik var.")
    return items


class PublicResponseTests(unittest.TestCase):
    def test_public_examples(self):
        for name, model in PUBLIC.items():
            with self.subTest(name=name):
                check_response(example(name), model)

    def test_placement_hint_and_answer(self):
        step = example("verified_step")
        schemas.VerifiedStep.model_validate(step, strict=True)
        state = example("state")
        state.update(status="placement", levels=[], active_steps=[],
                     placement=[{"id": "p1", "step": step["public"]}])
        check_response(state, schemas.StateResponse)
        check_response({"hint": step["secret"]["hint"]}, schemas.HintResponse)
        answer = check_response(example("answer_response"), schemas.AnswerResponse)
        self.assertEqual(answer.correct_option, step["secret"]["correct_option"])
        self.assertTrue(answer.summary.concept_changes)

    def test_private_field_before_model_parsing(self):
        state = example("state")
        state["active_steps"][-1]["step"]["role"] = "review"
        with self.assertRaisesRegex(AssertionError, "gizli alan"):
            check_response(state, schemas.StateResponse)

    def test_nested_private_fields_and_exact_keys(self):
        for field in PRIVATE | {"correct_option"}:
            with self.subTest(field=field), self.assertRaises(AssertionError):
                check_public({"nested": [{field: None}]}, answer=True)
        with self.assertRaises(AssertionError):
            check_public({"correct_option": "1"})
        check_public({"correct_option": "2", "summary": [{"leaf_before": 2, "leaf_after": 3}]},
                     answer=True)

    def test_forbidden_text_in_nested_values(self):
        for text in [*catalog.FORBIDDEN_PHRASES, *catalog.TAGS]:
            with self.assertRaisesRegex(AssertionError, "yasak söz"):
                check_public({"summary": [{"description": f"Örnek ({text})!"}]}, answer=True)
        self.assertEqual(len(catalog.TAGS), 17)
        for text in ("YANILGI", "MİSCONCEPTİON", "HATA YAPTIN"):
            data = example("state")
            data["active_steps"][-1]["step"]["options"][0]["text"] = text
            with self.assertRaisesRegex(AssertionError, "yasak söz"):
                check_response(data, schemas.StateResponse)

    def test_trace_contract(self):
        self.assertNotIn("student", schemas.TRACE_ROLES)
        data = example("trace")
        items = check_trace(data)
        self.assertTrue(any(item.hidden for item in items))
        self.assertTrue(all(type(item.id) is int for item in items))
        with self.assertRaisesRegex(AssertionError, "TraceItem"):
            check_trace([{**data[0], "id": str(data[0]["id"])}])
        next(row for row in data if row["hidden"])["payload"] = {"score": 1}
        with self.assertRaisesRegex(AssertionError, "Gizli iz"):
            check_trace(data)


class TraceRouteTests(unittest.IsolatedAsyncioTestCase):
    async def test_student_trace_route(self):
        from types import SimpleNamespace
        try:
            from app.api.trace import router
        except ModuleNotFoundError as error:
            if error.name in {"app", "app.api", "app.api.trace"}:
                self.skipTest("API-10 henüz yok veya backend Python yolunda değil")
            raise
        from fastapi import FastAPI
        from app.auth import current_user
        from app.db import get_session

        app = FastAPI()
        app.include_router(router)
        app.dependency_overrides[current_user] = lambda: SimpleNamespace(role="student")
        app.dependency_overrides[get_session] = lambda: None
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            response = await client.get("/api/trace?since=0")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json(), TRACE_DENIAL)


@unittest.skipUnless(os.getenv("TREEWAY_SECURITY_URL"), "Canlı API testi etkin değil")
class LiveResponseTests(unittest.TestCase):
    def setUp(self):
        self.client = httpx.Client(base_url=os.environ["TREEWAY_SECURITY_URL"],
                                   timeout=65, trust_env=False, follow_redirects=False)
        self.addCleanup(self.client.close)

    def request(self, method, path, expected=200, model=None, **kwargs):
        response = self.client.request(method, path, **kwargs)
        body = response.json()
        if path.split("?")[0] != "/api/trace":
            is_answer = method == "POST" and ANSWER.fullmatch(path) and response.status_code == 200
            if model and response.status_code == 200:
                self.assertEqual(model is schemas.AnswerResponse, bool(is_answer))
                check_response(body, model)
            else:
                check_public(body)
        self.assertEqual(response.status_code, expected)
        return body

    def test_student_trace(self):
        session = self.request("POST", "/api/auth/login", model=schemas.SessionResponse, json={
            "username": os.environ["TREEWAY_TEST_STUDENT"],
            "password": os.environ["STUDENT_PASSWORD"],
        })
        self.assertIs(session["can_view_trace"], False)
        self.client.headers["Authorization"] = "Bearer " + session["token"]
        denial = self.request("GET", "/api/trace?since=0", expected=403)
        self.assertEqual(denial, TRACE_DENIAL)

    def test_jury_course(self):
        self.assertEqual(self.request("GET", "/api/health"),
                         {"api": "ok", "db": "ok", "runner": "ok"})
        self.request("GET", "/api/me/profile", expected=401)
        session = self.request("POST", "/api/auth/demo", model=schemas.SessionResponse,
                               json={"template": "jury"})
        self.client.headers["Authorization"] = "Bearer " + session["token"]
        profile = self.request("GET", "/api/me/profile", model=schemas.ProfileResponse)
        self.request("PATCH", "/api/me", model=schemas.ProfileResponse,
                     json={"avatar": profile["avatar"]})
        course = self.request("POST", "/api/courses", model=schemas.StateResponse, json={
            "topic": example("state")["topic"], "step_count": 2,
        })
        path = "/api/courses/" + course["course_id"]
        self.assertTrue(course["placement"])
        self.request("POST", path + "/placement", model=schemas.StateResponse, json={"answers": [
            {"id": item["id"], "answer_option": None} for item in course["placement"]
        ]})
        for _ in range(2):
            deadline = time.monotonic() + 75
            while True:
                state = self.request("GET", path + "/state", model=schemas.StateResponse)
                step = next((s for s in state["active_steps"] if not s["answered"]), None)
                if step and step["status"] in ("ready", "fallback"):
                    break
                if time.monotonic() >= deadline:
                    self.fail("Adım zamanında hazırlanmadı.")
                time.sleep(2)
            base = "/api/steps/" + step["id"]
            self.request("POST", base + "/hint", model=schemas.HintResponse)
            answer = self.request("POST", base + "/answer", model=schemas.AnswerResponse,
                                  json={"answer_option": None, "duration_ms": 0,
                                        "request_id": uuid4().hex})
            self.assertIn("correct_option", answer)
        self.assertTrue(answer["level_complete"])
        check_trace(self.request("GET", "/api/trace?since=0"))
        self.request("GET", "/api/me/profile", model=schemas.ProfileResponse)
