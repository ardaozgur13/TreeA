from app.learner_model import apply_answer, place
from app.planner import plan
from contracts.schemas import Concept, Evaluation, Graph, PlacementResult


GRAPH = Graph(topic="Test", supported=True, concepts=[
    Concept(key="a", name="A", order_index=0),
    Concept(key="b", name="B", order_index=1, prerequisites=["a"]),
    Concept(key="c", name="C", order_index=2, prerequisites=["b"]),
])
RIGHT = Evaluation(correct=True, score_delta=20, xp=10)
WRONG = Evaluation(correct=False, score_delta=-15, xp=0, misconception_tag="aliasing")


def test_transitive_placement():
    answer = PlacementResult(concept="c", correct=True)
    state = place(GRAPH, [answer])
    assert all(m.score == 60 and m.status == "learning" for m in state.mastery)
    assert state.graph is not GRAPH
    blocked = place(GRAPH, [answer, PlacementResult(concept="a", correct=False)])
    assert all(m.status == "unseen" and m.score is None for m in blocked.mastery)


def test_intervals_and_clamping():
    level, state = plan(place(GRAPH, []), 2, 1)
    step = level.steps[0]
    for seq, delay in enumerate([1, 2, 4, 4], 1):
        if seq > 1:
            level, state = plan(state, 2, seq)
            step = next(s for s in level.steps if s.concept == "a")
        state = apply_answer(state, step, RIGHT, seq, True)
        m = state.mastery[0]
        assert m.next_review_level == seq + delay
        assert m.score == min(100, 40 + seq * 20)
        assert m.status == ("learning" if seq == 1 else "review")
    state = apply_answer(state, step, WRONG, 5, True)
    m = state.mastery[0]
    assert (m.score, m.status, m.next_review_level, m.interval) == (85, "learning", 6, 1)


def test_repeated_steps_and_resolution():
    level, state = plan(place(GRAPH, []), 2, 1)
    state = apply_answer(state, level.steps[0], WRONG, 1, False)
    assert state.mastery[0].score == 25 and state.mastery[0].fail_streak == 0
    assert state.misconceptions[0].status == "suspected"
    state = apply_answer(state, level.steps[1], WRONG, 1, True)
    assert state.mastery[0].score == 10 and state.mastery[0].fail_streak == 1
    assert state.misconceptions[0].status == "confirmed"
    snapshot = state.model_copy(deep=True)
    level, updated = plan(state, 2, 2)
    assert state == snapshot and not updated.current_level
    assert updated.misconceptions[0].targeted_levels == 1
    assert level.steps[0].needs_intro
    updated = apply_answer(updated, level.steps[0], WRONG, 2, False)
    updated = apply_answer(updated, level.steps[1], RIGHT, 2, True)
    assert updated.mastery[0].fail_streak == 0
    assert updated.misconceptions[0].status == "resolved"


def test_safe_plan_preserves_pending_backtrack():
    state = place(GRAPH, [])
    state.mastery[1].status = "learning"
    state.mastery[1].score = 65
    state.mastery[1].fail_streak = 2
    level, updated = plan(state, 3, 1)
    assert level.safe and len(level.steps) == 3
    assert all(s.concept == "b" and s.difficulty == 1 for s in level.steps)
    assert updated.mastery[1].fail_streak == 2
