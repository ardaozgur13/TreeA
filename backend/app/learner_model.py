from contracts.schemas import (
    Evaluation, Graph, LearnerState, LevelResult, Mastery, Misconception,
    PlacementResult, PlanStep,
)


def place(graph: Graph, answers: list[PlacementResult]) -> LearnerState:
    graph = graph.model_copy(deep=True)
    graph.concepts.sort(key=lambda c: c.order_index)
    parents = {c.key: c.prerequisites for c in graph.concepts}
    missed = {a.concept for a in answers if not a.correct}
    known = set()
    for answer in answers:
        if not answer.correct:
            continue
        pending = [answer.concept]
        path = set()
        while pending:
            key = pending.pop()
            if key not in path:
                path.add(key)
                pending.extend(parents[key])
        if path.isdisjoint(missed):
            known.update(path)
    return LearnerState(graph=graph, mastery=[
        Mastery(concept=k, status="learning", score=60) if k in known
        else Mastery(concept=k) for k in parents
    ])


def _update_tags(state: LearnerState, key: str, ev: Evaluation) -> None:
    if ev.correct:
        for item in state.misconceptions:
            if item.concept == key:
                item.status = "resolved"
    elif ev.misconception_tag is not None:
        tag = ev.misconception_tag
        for item in state.misconceptions:
            if item.concept == key and item.tag == tag:
                item.evidence_count += 1
                if item.status != "parked":
                    item.status = "confirmed" if item.targeted_levels < 3 else "parked"
                break
        else:
            state.misconceptions.append(Misconception(concept=key, tag=tag, evidence_count=1))


def apply_answer(state: LearnerState, step: PlanStep, ev: Evaluation,
                 seq: int, level_end: bool) -> LearnerState:
    """apply_answer puanı her cevapta, başarısızlık serilerini level sonunda günceller."""
    state = state.model_copy(deep=True)
    key = step.concept
    m = next(m for m in state.mastery if m.concept == key)
    start = 40 if m.status == "unseen" else m.score
    m.score = max(0, min(100, start + ev.score_delta))
    m.status = "review" if ev.correct and m.score >= 80 else "learning"
    # interval bir sonraki doğruda kullanılacak aralıktır.
    delay = m.interval if ev.correct else 1
    m.next_review_level = seq + delay
    m.interval = min(4, delay * 2) if ev.correct else 1
    _update_tags(state, key, ev)
    state.current_level.append(LevelResult(concept=key, correct=ev.correct))
    if level_end:
        passed = {}
        for result in state.current_level:
            passed[result.concept] = passed.get(result.concept, False) or result.correct
        for mastery in state.mastery:
            if mastery.concept in passed:
                mastery.fail_streak = 0 if passed[mastery.concept] else mastery.fail_streak + 1
        for item in state.misconceptions:
            if item.targeted_levels >= 3 and item.status != "resolved":
                item.status = "parked"
    return state
