"""Розбір тексту нагадування: «коли» + «що»."""
import re
from datetime import datetime, timedelta

UNITS = {
    "хв": "minutes", "хвилин": "minutes", "хвилину": "minutes", "хвилини": "minutes", "m": "minutes", "min": "minutes",
    "год": "hours", "годин": "hours", "годину": "hours", "години": "hours", "h": "hours",
    "дн": "days", "день": "days", "дні": "days", "днів": "days", "d": "days",
}

RE_IN = re.compile(r"^через\s+(\d+)?\s*([a-zа-яії]+)\.?\s+(.+)$", re.I | re.S)
RE_DAY = re.compile(r"^(сьогодні|завтра|післязавтра)\s+(\d{1,2})[:.](\d{2})\s+(.+)$", re.I | re.S)
RE_DATE = re.compile(r"^(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\s+(\d{1,2})[:.](\d{2})\s+(.+)$", re.S)
RE_TIME = re.compile(r"^(\d{1,2})[:.](\d{2})\s+(.+)$", re.S)


def parse(text: str, now: datetime):
    """Повертає (datetime, текст) або None, якщо формат не розпізнано.

    Помилку ValueError кидає, коли формат правильний, але дата неможлива.
    """
    text = text.strip()

    m = RE_IN.match(text)
    if m:
        unit = UNITS.get(m.group(2).lower())
        if unit:
            n = int(m.group(1) or 1)
            return now + timedelta(**{unit: n}), m.group(3).strip()

    m = RE_DAY.match(text)
    if m:
        shift = {"сьогодні": 0, "завтра": 1, "післязавтра": 2}[m.group(1).lower()]
        day = now + timedelta(days=shift)
        when = day.replace(hour=int(m.group(2)), minute=int(m.group(3)), second=0, microsecond=0)
        return when, m.group(4).strip()

    m = RE_DATE.match(text)
    if m:
        d, mo, y, h, mi, what = m.groups()
        year = int(y) + (2000 if y and len(y) == 2 else 0) if y else now.year
        when = now.replace(year=year, month=int(mo), day=int(d), hour=int(h), minute=int(mi), second=0, microsecond=0)
        if not y and when <= now:
            when = when.replace(year=year + 1)
        return when, what.strip()

    m = RE_TIME.match(text)
    if m:
        when = now.replace(hour=int(m.group(1)), minute=int(m.group(2)), second=0, microsecond=0)
        if when <= now:
            when += timedelta(days=1)
        return when, m.group(3).strip()

    return None
