import random

import pytest

from app.evaluator import evaluate
from app.learner_model import apply_answer, place
from app.planner import plan
from contracts.catalog import CONCEPTS
from contracts.schemas import Concept, Graph, PlacementResult, StepSecret


def make_graph():
    return Graph(topic="Python", supported=True, concepts=[
        Concept(key=k, name=name, prerequisites=parents, order_index=i,
                misconception_tags=tags)
        for i, (k, name, parents, tags) in enumerate(CONCEPTS)
    ])


GRAPH = make_graph()
KEYS = [c.key for c in GRAPH.concepts]
PARENTS = {c.key: c.prerequisites for c in GRAPH.concepts}
SECRETS = {
    c.key: StepSecret(correct_option="o2", option_tags={
        "o1": c.misconception_tags[0], "o2": None, "o3": c.misconception_tags[1],
    }, hint="", explanation="") for c in GRAPH.concepts
}


def initial(results):
    questions = ("operators", "loops", "functions", "linear_prediction")
    return place(GRAPH, [PlacementResult(concept=k, correct=v)
                         for k, v in zip(questions, results, strict=True)])


def check_plan(before, level, after, count, seq):
    assert not level.safe and level.seq == seq and len(level.steps) == count
    assert not after.current_level
    old = {m.concept: m for m in before.mastery}
    seen = [k for k in KEYS if old[k].status != "unseen"]
    frontier = [k for k in KEYS if k not in seen and
                all(p in seen and old[p].score >= 60 for p in PARENTS[k])]
    active = [t for t in before.misconceptions if t.status in ("confirmed", "suspected")
              and t.targeted_levels < 3 and t.concept in seen]
    active.sort(key=lambda t: (-t.evidence_count, KEYS.index(t.concept)))
    failed = [k for k in seen if old[k].fail_streak >= 2]
    expected = []
    if active:
        expected.append(("misconception", active[0].concept))
    if failed:
        parents = PARENTS[failed[0]]
        back = min(parents, key=lambda k: (old[k].score, KEYS.index(k)), default=failed[0])
        expected.append(("step_back", back))
    if frontier:
        expected.append(("new", frontier[0]))
    available = [k for k in seen if k not in {key for _, key in expected}]
    available.sort(key=lambda k: old[k].score)
    due = [k for k in available if old[k].status == "learning" or
           (old[k].next_review_level or seq + 1) <= seq]
    if due:
        expected.append(("review", due[0]))
        available.remove(due[0])
    expected.extend(("review", k) for k in available)
    first_role = expected[0][0]
    if first_role == "review":
        assert (level.side, level.note) == ("center", "tekrar")
    elif first_role == "new":
        assert level.side == ("left" if seq % 2 else "right")
        assert level.note == "yeni kavram"
    else:
        assert level.side == ("right" if seq % 2 else "left")
        assert level.note == "yeni örneklerle"
    assert len({s.concept for s in level.steps if s.role == "new"}) <= 1
    for i, step in enumerate(level.steps):
        key = step.concept
        assert step.idx == i + 1
        assert (step.role, key) == (expected[i] if i < len(expected) else expected[0])
        if key not in seen:
            assert step.role == "new" and key in frontier
        if step.role == "misconception":
            assert step.target_misconception == active[0].tag
            assert step.needs_intro == (active[0].status == "confirmed")
        else:
            assert step.target_misconception is None and not step.needs_intro
        if step.role == "new" or (step.role == "step_back" and not PARENTS[failed[0]]):
            assert step.difficulty == 1
        else:
            assert step.difficulty == 1 + (old[key].score >= 40) + (old[key].score >= 70)
    for m in after.mastery:
        assert m.fail_streak == (0 if m.concept in failed[:1] else old[m.concept].fail_streak)
    for prev, curr in zip(before.misconceptions, after.misconceptions, strict=True):
        assert curr.targeted_levels == prev.targeted_levels + int(bool(active) and prev is active[0])
        assert curr.targeted_levels <= 3


def play(state, count, choose):
    for seq in range(1, 13):
        level, updated = plan(state, count, seq)
        check_plan(state, level, updated, count, seq)
        state = updated
        for step in level.steps:
            option, hint = choose(step.concept)
            ev = evaluate(SECRETS[step.concept], option, hint)
            state = apply_answer(state, step, ev, seq, step.idx == count)
        for tag in state.misconceptions:
            if tag.targeted_levels == 3:
                assert tag.status in ("resolved", "parked")
    return state


@pytest.mark.parametrize("count", [2, 3, 4])
def test_random_students(count):
    rng = random.Random(2026 + count)

    def choose(key):
        return rng.choice(("o1", "o2", "o2", "o3", None)), rng.random() < 0.25

    for _ in range(count - 2, 5000, 3):
        play(initial([rng.random() < 0.5 for _ in range(4)]), count, choose)


@pytest.mark.parametrize("count", [2, 3, 4])
def test_profiles(count):
    perfect = play(place(GRAPH, []), count, lambda k: ("o2", False))
    assert all(m.score >= 60 for m in perfect.mastery)
    wrong = play(place(GRAPH, []), count, lambda k: ("o3", False))
    assert wrong.mastery[0].score == 0
    stuck = play(place(GRAPH, []), count, lambda k: ("o1" if k == "functions" else "o2", False))
    assert stuck.mastery[KEYS.index("linear_prediction")].status == "unseen"
    repeated = play(initial([True, True, False, False]), count, lambda k: ("o1", False))
    assert any(t.status == "parked" and t.targeted_levels == 3 for t in repeated.misconceptions)


def test_stage():
    state = initial([True, True, False, False])
    assert [m.score for m in state.mastery] == [60] * 3 + [None] * 6
    for seq, keys, xp in [(1, ["lists", "operators"], 20),
                          (2, ["functions", "conditions"], 15),
                          (3, ["dicts", "functions"], 10)]:
        level, state = plan(state, 2, seq)
        assert [s.concept for s in level.steps] == keys
        earned = 0
        for step in level.steps:
            if seq == 3 and step.idx == 2:
                break
            ev = evaluate(SECRETS[step.concept], "o2", step.concept == "functions")
            earned += ev.xp
            state = apply_answer(state, step, ev, seq, step.idx == 2)
        assert earned == xp

    index = KEYS.index("functions")
    assert state.mastery[index].score == 50
    outputs = {"[2]": "o1", "[1, 2]": "o2"}
    for output, score, key, side, note in [
        ("[2]", 35, "functions", "left", "yeni örneklerle"),
        ("[1, 2]", 70, "linear_prediction", "right", "yeni kavram"),
    ]:
        copy = state.model_copy(deep=True)
        ev = evaluate(SECRETS["functions"], outputs[output], False)
        answered = apply_answer(copy, level.steps[-1], ev, 3, True)
        assert copy == state and answered.mastery[index].score == score
        branch, _ = plan(answered, 2, 4)
        assert (branch.steps[0].concept, branch.side, branch.note) == (key, side, note)
        assert GRAPH.concepts[KEYS.index(key)].name in branch.reason
