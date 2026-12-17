# Notes — IBAN e1 improvement

Scoring (RULES.txt, read twice): Fastest. Must pass every hidden test
(~1M lines / 10 tests, 1.9 s cap each); among passers least CPU over
repeated timed runs, net of null-entry control, wins. Paid 3, blind:
no board score/rank available, so no gap or cutoff figure exists —
board state unproven, nothing here predicts rank.

Three biggest score determinants:
1. Per-byte scan cost over ~100k lines/test (spaces, case, fold).
2. Mod-97 reduction frequency / exactness in doubles (no BigInt).
3. Fast skip of already-invalid lines + output writing per line.

One variable changed: body scan (chars 4..end, bulk of each line) is
now a tight dedicated loop entered after the 2 check digits, instead
of per-character pos<2 / pos<4 dispatch. Same val/mul fold, same
1e13 reduction, same 34-char cap, same bad-line skip. Checksum and
CC/VALID output unchanged by construction; verified by differential
test vs original (local validity only, not a score).
