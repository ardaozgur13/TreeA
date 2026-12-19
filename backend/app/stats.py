from datetime import date, datetime, timedelta, timezone

from contracts.schemas import Badge, History, Stats


TURKEY = timezone(timedelta(hours=3))


def _utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _local_day(value: datetime) -> date:
    return _utc(value).astimezone(TURKEY).date()


def compute_stats(h: History, now: datetime) -> Stats:
    days = {_local_day(a.created_at) for a in h.attempts}
    days.update(_local_day(t) for t in h.level_finished_at)
    day = _local_day(now)
    if day not in days:
        day -= timedelta(days=1)
    streak = 0
    while day in days:
        streak += 1
        day -= timedelta(days=1)

    total_ms = sum(max(0, min(a.duration_ms, 300_000)) for a in h.attempts)
    return Stats(
        levels_done=len(h.level_finished_at),
        answered=len(h.attempts),
        correct=sum(a.correct for a in h.attempts),
        seconds=(total_ms + 500) // 1000,
        streak_days=streak,
        xp=sum(a.xp for a in h.attempts),
        concepts_seen=h.concepts_seen,
        concepts_total=h.concepts_total,
    )


def _has_recovered(h: History) -> bool:
    first_miss = {}
    for attempt in sorted(h.attempts, key=lambda a: _utc(a.created_at)):
        when = _utc(attempt.created_at)
        if not attempt.correct:
            first_miss.setdefault(attempt.concept, when)
        elif attempt.concept in first_miss and first_miss[attempt.concept] < when:
            return True
    return False


def badges(h: History) -> list[Badge]:
    answered = len(h.attempts)
    levels = len(h.level_finished_at)
    hint = any(a.hint_used for a in h.attempts)
    winter = any(
        (day.month, day.day) >= (12, 15) or (day.month, day.day) <= (1, 7)
        for day in map(_local_day, h.level_finished_at)
    )
    rules = [
        ("ilk_filiz", "İlk Filiz", "1 soru cevapla", answered, 1),
        ("ilk_yaprak", "İlk Yaprak", "1 level tamamla", levels, 1),
        ("dort_adim", "Dört Adım", "4 soru cevapla", answered, 4),
        ("kok_saldim", "Kök Saldım", "3 level tamamla", levels, 3),
        ("dal_verdim", "Dal Verdim", "4 level tamamla", levels, 4),
        ("merakli", "Meraklı", "1 soruda ipucunu aç", int(hint), 1),
        ("yeniden_filiz", "Yeniden Filiz", "Önce kaçırdığın bir kavramda doğru cevap ver",
         int(_has_recovered(h)), 1),
        ("kasif", "Kâşif", "3 kavram gör", h.concepts_seen, 3),
        ("yeni_ufuk", "Yeni Ufuk", "8 kavram gör", h.concepts_seen, 8),
        ("kis_agaci", "Kış Ağacı", "15 Aralık - 7 Ocak arasında 1 level tamamla",
         int(winter), 1),
        ("on_yaprak", "On Yaprak", "10 level tamamla", levels, 10),
        ("ulu_cinar", "Ulu Çınar", "50 soru cevapla", answered, 50),
    ]
    return [
        Badge(key=key, name=name, condition=condition, earned=value >= target,
              progress=min(value, target), target=target)
        for key, name, condition, value, target in rules
    ]
