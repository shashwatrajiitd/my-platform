"""Regenerate the high-precision ordinates used by Order. Requires mpmath."""
from pathlib import Path
from urllib.request import urlopen
from mpmath import mp
import json

URL = "https://www.lmfdb.org/zeros/zeta/list?limit=256&format=plain"
mp.dps = 46
values = []
with urlopen(URL, timeout=25) as data:
    for line in data:
        index, ordinate = line.decode().split()
        assert int(index) == len(values) + 1
        # Verify the downloaded ordinates independently before rounding to
        # doubles in the browser. A small residual is evidence, not a proof.
        assert abs(mp.zeta(mp.mpc("0.5", ordinate))) < mp.mpf("1e-28")
        values.append(ordinate)
assert len(values) == 256
output = Path(__file__).resolve().parents[1] / "src/math/zetaZeros.json"
output.write_text(json.dumps(values, indent=2) + "\n")
