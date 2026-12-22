# Order numerical notes

## Sampling ζ(s)

The terrain evaluates the [Euler–Maclaurin continuation, NIST DLMF §25.2.9](https://dlmf.nist.gov/25.2#E9) with N = 22 and ten Bernoulli corrections. These settings target this view only. The 1,081 × 161 mesh covers −4 ≤ Im(s) ≤ 50 and −3.5 ≤ Re(s) ≤ 4.5 in increments of 0.05. Each grid sample stores the real and imaginary components in adjacent 32-bit floats. The pole at s = 1 has an explicit finite display cap. The point evaluator returns infinity there.

Rust calculates the grid in double precision. Factoring n⁻ˢ into an amplitude depending on the row and a phase depending on the column avoids repeating expensive evaluations. The browser uses a JavaScript version of the same formula if WebAssembly cannot load. A continuously sampled JavaScript evaluator supplies the moving point in the guided diagram.

From apps/web, rebuild the checked-in binary with a Rust toolchain that includes the wasm32-unknown-unknown target.

```sh
rustup target add wasm32-unknown-unknown
rustc --edition 2021 --crate-type cdylib --target wasm32-unknown-unknown \
  -O -C panic=abort -C strip=symbols scripts/zeta.rs -o public/math/zeta.wasm
```

## Zero ordinates

The [LMFDB zeta zero table](https://www.lmfdb.org/zeros/zeta/) supplies the positive imaginary parts of the first 256 pairs. The browser loads the decimal strings from src/math/zetaZeros.json and converts them to doubles once. The first ten positive zeros lie inside the terrain window. All 256 pairs contribute to the reconstruction.

The regeneration script independently checks each downloaded ordinate using mpmath at 46 decimal digits and requires an absolute residual below 10⁻²⁸. To refresh the table in a temporary environment from apps/web, run

```sh
python3 -m venv /tmp/order-data
/tmp/order-data/bin/python -m pip install mpmath==1.4.1
/tmp/order-data/bin/python scripts/zeta-data.py
```

These finite checks provide numerical evidence. The gallery distinguishes these numerical checks from the [November proof announcement](https://www.claymath.org/news/millennium-prize-problems-update/) and the [December formal verification reports](https://math.mit.edu/~drew/erh/). Review the dated summary in `src/math/ProofUpdate.tsx` when new information becomes available.

## Prime-power reconstruction

The [von Mangoldt explicit formula](https://mathworld.wolfram.com/ExplicitFormula.html) relates Chebyshev’s weighted count to zeros. Every prime power pᵏ adds log p to ψ(x). At a jump, ψ₀ uses the average of the left and right limits. The blue curve plots ψ₀(x) − x. The gold curve plots a partial sum

```text
−log(2π) − ½ log(1 − x⁻²) − 2 Re Σ x^ρ/ρ
```

The sum uses ρ = ½ + iγ for the chosen positive ordinates in increasing order. Taking twice the real part accounts for their conjugates. The first terms include the contribution from trivial zeros. Finite truncation leaves oscillations near jumps. Error need not decrease at every point as pairs are added.

From apps/web run the consistency checks with

```sh
npm test -- src/math/zeta.test.ts
```
