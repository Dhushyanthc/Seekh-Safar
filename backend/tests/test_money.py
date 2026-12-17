import json

import pytest

from app.settings import BACKEND_DIR
from app.story.money import money, money_problems

SEED = BACKEND_DIR / "data" / "seed"


@pytest.mark.parametrize("dish", ["biryani", "snacks", "mithai", "dosa"])
def test_money_matches_seed_stories(dish):
    p = json.loads((SEED / "profiles" / f"{dish}.json").read_text(encoding="utf-8"))
    story = json.loads((SEED / "stories" / f"{dish}.json").read_text(encoding="utf-8"))
    m = money(p["P"], p["S"], p["Pc"], p["qty"])
    assert m.as_dict() == story["money"]
    assert money_problems(m) == []


def test_money_checks_reject_a_bad_profile():
    assert money_problems(money(100, 60, 90, 300)) == ["0 < C < A < B", "B >= 20"]
