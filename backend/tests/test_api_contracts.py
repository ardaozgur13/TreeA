"""API-1: contracts/ gerçek Pydantic v2 ile yükleniyor ve örnekler şemaya uyuyor."""
import json
import re
from pathlib import Path

import pytest
from pydantic import BaseModel, TypeAdapter, ValidationError

from contracts import catalog, schemas as s

EXAMPLES = Path(__file__).resolve().parents[2] / "contracts" / "examples"


def load(name: str):
    return json.loads((EXAMPLES / name).read_text(encoding="utf-8"))


class RunRequest(BaseModel):
    codes: list[str]


class RunResponse(BaseModel):
    results: list[s.RunResult]


EXAMPLE_MODELS = {
    "answer_request.json": s.AnswerRequest,
    "answer_response.json": s.AnswerResponse,
    "draft.json": s.StepDraft,
    "profile.json": s.ProfileResponse,
    "session.json": s.SessionResponse,
    "state.json": s.StateResponse,
    "trace.json": list[s.TraceItem],
    "verified_step.json": s.VerifiedStep,
}


def test_every_example_has_a_model():
    names = {p.name for p in EXAMPLES.glob("*.json")}
    assert names == set(EXAMPLE_MODELS) | {"run.json"}


@pytest.mark.parametrize("name,model", EXAMPLE_MODELS.items())
def test_example_matches_schema(name, model):
    TypeAdapter(model).validate_python(load(name))


def test_run_example():
    data = load("run.json")
    req = RunRequest.model_validate(data["request"])
    res = RunResponse.model_validate(data["response"])
    assert len(req.codes) == len(res.results) <= 6


@pytest.mark.parametrize(
    "status,score,leaf",
    [("unseen", None, 0), ("unseen", 90, 0), ("learning", 0, 1), ("learning", 39, 1),
     ("learning", 40, 2), ("learning", 79, 2), ("review", 80, 3), ("review", 100, 3),
     ("learning", None, 0)],
)
def test_leaf_level_thresholds(status, score, leaf):
    assert s.leaf_level(status, score) == leaf


# ---- gizli alanlar: öğrenciye giden modellerde bu adlar hiç yok
HIDDEN = {"role", "option_tags", "misconception", "misconception_tag", "score", "before", "after"}
STUDENT_MODELS = [s.SessionResponse, s.StateResponse, s.HintResponse, s.AnswerResponse,
                  s.ProfileResponse, s.StepPublic, s.ConceptView, s.ConceptChange,
                  s.LevelSummary, s.LevelNode, s.StepSlot, s.PlacementQuestion, s.Stats, s.Badge]


def field_names(model: type[BaseModel], seen=None) -> set[str]:
    seen = seen if seen is not None else set()
    if model in seen:
        return set()
    seen.add(model)
    names = set(model.model_fields)
    for f in model.model_fields.values():
        for t in _types(f.annotation):
            if isinstance(t, type) and issubclass(t, BaseModel):
                names |= field_names(t, seen)
    return names


def _types(ann):
    args = getattr(ann, "__args__", None)
    if not args:
        return [ann]
    out = []
    for a in args:
        out += _types(a)
    return out


@pytest.mark.parametrize("model", STUDENT_MODELS, ids=lambda m: m.__name__)
def test_student_models_have_no_hidden_fields(model):
    assert field_names(model) & HIDDEN == set()


def test_correct_option_only_in_answer_response():
    for model in STUDENT_MODELS:
        has = "correct_option" in field_names(model)
        assert has == (model is s.AnswerResponse), model.__name__


@pytest.mark.parametrize("model", [s.SessionResponse, s.StateResponse, s.ProfileResponse])
def test_can_view_trace_present(model):
    assert model.model_fields["can_view_trace"].annotation is bool


def test_trace_roles():
    assert set(s.TRACE_ROLES) == {"jury", "stage", "demo_copy", "admin"}
    assert "student" not in s.TRACE_ROLES


# ---- istekler: bilinmeyen alan 422
@pytest.mark.parametrize(
    "model,data",
    [(s.LoginRequest, {"username": "a", "password": "b", "role": "admin"}),
     (s.ProfilePatch, {"display_name": "Ayşe", "role": "admin"}),
     (s.AnswerRequest, {"answer_option": "o1", "duration_ms": 1, "request_id": "12345678", "x": 1}),
     (s.DemoRequest, {"template": "admin"}),
     (s.CourseRequest, {"topic": "a" * 201}),
     (s.CourseRequest, {"topic": "Python", "step_count": 9})],
)
def test_requests_reject_bad_input(model, data):
    with pytest.raises(ValidationError):
        model.model_validate(data)


# ---- katalog
def test_catalog_shape():
    keys = [c[0] for c in catalog.CONCEPTS]
    assert len(keys) == 9 == len(set(keys))
    assert len(catalog.TAGS) == 17
    assert len(catalog.AVATARS) == 6
    for i, (key, name, prereqs, tags) in enumerate(catalog.CONCEPTS):
        assert re.fullmatch(r"[a-z_]+", key)
        assert all(p in keys[:i] for p in prereqs), key  # önkoşul haritada önce gelir
        assert 2 <= len(tags) and all(t in catalog.TAGS for t in tags), key
    for k in ("functions", "linear_prediction", "loops", "lists", "dicts"):
        assert k in keys
    assert catalog.REQUIRES_NUMPY == set()


def test_catalog_tag_lines_match_ui11_pattern():
    text = (EXAMPLES.parent / "catalog.py").read_text(encoding="utf-8")
    found = re.findall(r'^ {4}"([a-z_]+)": "', text, re.M)
    assert sorted(found) == sorted(catalog.TAGS)


@pytest.mark.parametrize("text,hit", [
    ("Harika!", []), ("Bu bir YANILGI", ["yanılgı"]), ("Hata yaptın", ["hata yaptın"]),
    ("mutable_default var", ["mutable_default"]), ("MISCONCEPTION", ["misconception"])])
def test_forbidden_in(text, hit):
    assert catalog.forbidden_in(text) == hit


def _strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from _strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from _strings(v)


@pytest.mark.parametrize("name", ["answer_response.json", "profile.json", "session.json", "state.json"])
def test_student_examples_have_no_forbidden_words(name):
    for text in _strings(load(name)):
        assert catalog.forbidden_in(text) == [], text
