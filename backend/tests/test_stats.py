import random
from datetime import datetime, timedelta, timezone

import pytest

from app.stats import badges, compute_stats
from contracts.catalog import forbidden_in
from contracts.schemas import AttemptView, History, Stats


NOW = datetime(2026, 12, 31, 21)
DAY = timedelta(days=1)


def attempt(at=NOW, concept="loops", correct=True, hint=False, ms=0):
    return AttemptView(concept=concept, correct=correct, hint_used=hint,
                       xp=(5 if hint else 10) if correct else 0,
                       duration_ms=ms, created_at=at)


def earned(h):
    return {b.key for b in badges(h) if b.earned}


def test_empty_history_and_badge_copy():
    h = History()
    assert compute_stats(h, NOW) == Stats(
        levels_done=0, answered=0, correct=0, seconds=0, streak_days=0,
        xp=0, concepts_seen=0, concepts_total=0,
    )
    result = badges(h)
    assert [b.key for b in result] == [
        "ilk_filiz", "ilk_yaprak", "dort_adim", "kok_saldim", "dal_verdim",
        "merakli", "yeniden_filiz", "kasif", "yeni_ufuk", "kis_agaci",
        "on_yaprak", "ulu_cinar",
    ]
    assert [b.target for b in result] == [1, 1, 4, 3, 4, 1, 1, 3, 8, 1, 10, 50]
    for badge in result:
        assert badge.progress == 0 and not badge.earned
        assert not forbidden_in(badge.name + " " + badge.condition)


def test_duration_and_totals():
    h = History(attempts=[
        attempt(ms=-8000, correct=False), attempt(ms=300_000),
        attempt(ms=900_000, hint=True), attempt(ms=300), attempt(ms=300),
    ], level_finished_at=[NOW, NOW], concepts_seen=3, concepts_total=9)
    snapshot = h.model_copy(deep=True)
    assert compute_stats(h, NOW) == Stats(
        levels_done=2, answered=5, correct=4, seconds=601, streak_days=1,
        xp=35, concepts_seen=3, concepts_total=9,
    )
    assert earned(h) == {"ilk_filiz", "ilk_yaprak", "dort_adim", "merakli",
                         "kasif", "kis_agaci"}
    assert h == snapshot


@pytest.mark.parametrize("offset,expected", [(0, 3), (1, 3), (2, 0)])
def test_midnight_new_year_and_gap(offset, expected):
    midnight = datetime.fromisoformat("2027-01-01T00:00:00+03:00")
    h = History(attempts=[attempt(NOW - timedelta(seconds=1)), attempt(midnight)],
                level_finished_at=[NOW, NOW - 2 * DAY, NOW - 4 * DAY])
    assert compute_stats(h, NOW + offset * DAY).streak_days == expected
    assert compute_stats(h, midnight + offset * DAY).streak_days == expected


@pytest.mark.parametrize("utc,expected", [
    ("2026-12-14T20:59:59", False), ("2026-12-14T21:00:00", True),
    ("2027-01-07T20:59:59+00:00", True), ("2027-01-07T21:00:00+00:00", False),
])
def test_winter_window(utc, expected):
    h = History(level_finished_at=[datetime.fromisoformat(utc)])
    assert ("kis_agaci" in earned(h)) == expected


def test_recovery_requires_later_success_on_same_concept():
    h = History(attempts=[
        attempt(NOW - DAY), attempt(NOW, correct=False),
        attempt(NOW + DAY, "lists"), attempt(NOW.replace(tzinfo=timezone.utc)),
    ])
    assert "yeniden_filiz" not in earned(h)
    h.attempts.insert(0, attempt(NOW + timedelta(seconds=1)))
    snapshot = h.model_copy(deep=True)
    assert "yeniden_filiz" in earned(h)
    assert h == snapshot


def test_growing_history_keeps_badges():
    rng = random.Random(417)
    h = History(concepts_total=9)
    previous = set()
    for _ in range(300):
        at = NOW + timedelta(hours=rng.randint(-1200, 1200))
        action = rng.randrange(4)
        if action == 0:
            h.level_finished_at.append(at)
        elif action == 1:
            h.concepts_seen = min(9, h.concepts_seen + 1)
        else:
            h.attempts.append(attempt(at, rng.choice(["lists", "loops"]),
                                      rng.random() < 0.5, rng.random() < 0.25))
        result = badges(h)
        for b in result:
            assert 0 <= b.progress <= b.target
            assert b.earned == (b.progress >= b.target)
        current = {b.key for b in result if b.earned}
        assert previous <= current
        previous = current
    assert len(previous) == 12
