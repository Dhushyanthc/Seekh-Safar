"""The money model from rule_contract.json, identical to frontend/src/story/money.ts.

JS Math.round rounds .5 up; Python's round() rounds to even, so `jsround` is used everywhere.
"""

import math
from dataclasses import asdict, dataclass

COMMISSION_RATE = 0.25
OFFER_RATE = 0.1
PACK_WRONG = 15
PACK_RIGHT = 10
GAS = 8


def jsround(x: float) -> int:
    return math.floor(x + 0.5)


def comm(p: int) -> int:
    return jsround(p * COMMISSION_RATE)


def off(p: int) -> int:
    return jsround(p * OFFER_RATE)


@dataclass(frozen=True)
class Money:
    A: int
    B: int
    C: int
    qC: int
    thought: int
    Am: int
    Bm: int
    Cm: int
    gap: int

    def as_dict(self) -> dict:
        return asdict(self)


def money(P: int, S: int, Pc: int, qty: int) -> Money:
    a = P - S - comm(P) - PACK_WRONG - off(P) - GAS
    b = P - S - comm(P) - PACK_RIGHT - GAS
    c = Pc - S - comm(Pc) - PACK_WRONG - off(Pc) - GAS
    qc = jsround(qty * 1.25)
    return Money(A=a, B=b, C=c, qC=qc, thought=(P - S) * qty, Am=a * qty, Bm=b * qty, Cm=c * qc, gap=P - S)


def money_problems(m: Money) -> list[str]:
    """The contract's must_hold checks; empty list = ok."""
    out = []
    if not (0 < m.C < m.A < m.B):
        out.append("0 < C < A < B")
    if not m.B >= 20:
        out.append("B >= 20")
    if not m.thought >= 2 * m.Am:
        out.append("thought_month >= 2 * A_month")
    return out
