from contracts.schemas import LearnerState, LevelPlan, PlanStep


def plan(state: LearnerState, step_count: int, seq: int) -> tuple[LevelPlan, LearnerState]:
    """plan hedef sayısını artırır, plana giren geri adımın serisini sıfırlar ve current_level'ı boşaltır."""
    if step_count not in (2, 3, 4) or not state.graph.supported:
        raise ValueError("Bu harita veya adım sayısı için plan oluşturulamıyor.")
    state = state.model_copy(deep=True)
    state.current_level.clear()
    concepts = {c.key: c for c in sorted(state.graph.concepts, key=lambda c: c.order_index)}
    mastery = {m.concept: m for m in state.mastery}
    seen = [k for k in concepts if mastery[k].status != "unseen"]
    seen.sort(key=lambda k: mastery[k].score)
    steps = []
    reasons = []

    def add(key, role, reason, *, easy=False, target=None):
        score = mastery[key].score
        difficulty = 1 if easy or score < 40 else 2 if score < 70 else 3
        steps.append(PlanStep(
            idx=len(steps) + 1, role=role, concept=key, difficulty=difficulty,
            target_misconception=target.tag if target else None,
            needs_intro=target is not None and target.status == "confirmed",
        ))
        reasons.append(f"{concepts[key].name} — {reason}.")

    target = max(
        (t for t in state.misconceptions if t.concept in seen
         and t.status in ("suspected", "confirmed") and t.targeted_levels < 3),
        key=lambda t: (t.evidence_count, -concepts[t.concept].order_index),
        default=None,
    )
    if target:
        add(target.concept, "misconception",
            f"en çok kanıt toplanan yanılgı ({target.evidence_count} seçim)", target=target)

    failed = next((k for k in concepts if k in seen and mastery[k].fail_streak >= 2), None)
    safe = False
    if failed is not None:
        parents = concepts[failed].prerequisites
        parent = next((k for k in seen if k in parents), None)
        if parents and parent is None:
            safe = True
        else:
            add(parent or failed, "step_back",
                f"{concepts[failed].name} için iki başarısız level sonrası geri adım",
                easy=not parents)

    if len(steps) < step_count:
        for key, concept in concepts.items():
            if key not in seen and all(p in seen and mastery[p].score >= 60
                                       for p in concept.prerequisites):
                add(key, "new", "önkoşulları sağlanan ilk yeni kavram", easy=True)
                break

    remaining = [k for k in seen if all(s.concept != k for s in steps)]
    for key in remaining:
        if len(steps) == step_count:
            break
        m = mastery[key]
        if m.status == "learning" or (m.next_review_level is not None and m.next_review_level <= seq):
            add(key, "review", "tekrar bekleyenler arasında en düşük puan")
            remaining.remove(key)
            break
    for key in remaining:
        if len(steps) == step_count:
            break
        add(key, "review", "kalan kavramlar arasında en düşük puan")

    if safe or not steps:
        safe = True
        steps.clear()
        reasons.clear()
        root = next((k for k in concepts if not concepts[k].prerequisites), None)
        if not seen and root is None:
            raise ValueError("Haritada başlangıç kavramı yok.")
        add(seen[0] if seen else root, "review" if seen else "new",
            "güvenli başlangıç", easy=True)
    else:
        if target:
            target.targeted_levels += 1
        if failed is not None:
            mastery[failed].fail_streak = 0

    first = steps[0]
    while len(steps) < step_count:
        steps.append(first.model_copy(update={"idx": len(steps) + 1}))
    if first.role == "review":
        side, note = "center", "tekrar"
    elif first.role == "new":
        side, note = ("left" if seq % 2 else "right"), "yeni kavram"
    else:
        side, note = ("right" if seq % 2 else "left"), "yeni örneklerle"
    return LevelPlan(seq=seq, steps=steps, reason=" ".join(reasons),
                     safe=safe, side=side, note=note), state
