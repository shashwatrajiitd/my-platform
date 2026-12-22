// From apps/web, with the wasm32-unknown-unknown target installed:
// rustc --edition 2021 --crate-type cdylib --target wasm32-unknown-unknown \
//   -O -C panic=abort -C strip=symbols scripts/zeta.rs -o public/math/zeta.wasm
//
// Euler–Maclaurin continuation, DLMF 25.2.9. For this bounded window a fixed
// N lets the entire grid share the same table of exp(-it log n) factors.
const W: usize = 1081;
const H: usize = 161;
const N: usize = 22;
const COEFFICIENTS: [f64; 10] = [
    1.0 / 12.0,
    -1.0 / 720.0,
    1.0 / 30240.0,
    -1.0 / 1209600.0,
    1.0 / 47900160.0,
    -691.0 / 1307674368000.0,
    1.0 / 74724249600.0,
    -3617.0 / 10670622842880000.0,
    43867.0 / 5109094217170944000.0,
    -174611.0 / 802857662698291200000.0,
];
static mut FIELD: [f32; W * H * 2] = [0.; W * H * 2];

#[no_mangle]
pub extern "C" fn sample() -> *const f32 {
    let mut factors = [[0.0; N]; H];
    for (row, powers) in factors.iter_mut().enumerate() {
        let sigma = row as f64 / 20.0 - 3.5;
        for (n, v) in powers.iter_mut().enumerate() {
            *v = ((n + 1) as f64).powf(-sigma);
        }
    }
    let mut wave = [(0.0, 0.0); N];
    let d = N as f64;
    for col in 0..W {
        let t = col as f64 / 20.0 - 4.0;
        for (n, v) in wave.iter_mut().enumerate() {
            let angle = -t * ((n + 1) as f64).ln();
            *v = (angle.cos(), angle.sin());
        }
        for (row, powers) in factors.iter().enumerate() {
            let sigma = row as f64 / 20.0 - 3.5;
            let k = (col + row * W) * 2;
            if sigma == 1.0 && t == 0.0 {
                // Finite cap at the pole for the mesh only.
                unsafe {
                    FIELD[k] = 1e6;
                    FIELD[k + 1] = 0.;
                }
                continue;
            }
            let mut x = 0.;
            let mut y = 0.;
            for n in 0..N - 1 {
                x += powers[n] * wave[n].0;
                y += powers[n] * wave[n].1;
            }
            let norm = d / ((sigma - 1.0).powi(2) + t * t);
            let mut a = (sigma - 1.0) * norm + 0.5;
            let mut b = -t * norm;
            let mut p = sigma / d;
            let mut q = t / d;
            for (i, c) in COEFFICIENTS.iter().enumerate() {
                a += p * c;
                b += q * c;
                // Rising factorial, with N^(-2) absorbed each step.
                let u = sigma + (2 * i + 1) as f64;
                let m = (u * (u + 1.0) - t * t) / (d * d);
                let n = (2.0 * u + 1.0) * t / (d * d);
                (p, q) = (p * m - q * n, p * n + q * m);
            }
            x += powers[N - 1] * (a * wave[N - 1].0 - b * wave[N - 1].1);
            y += powers[N - 1] * (b * wave[N - 1].0 + a * wave[N - 1].1);
            unsafe {
                FIELD[k] = x as f32;
                FIELD[k + 1] = y as f32;
            }
        }
    }
    std::ptr::addr_of!(FIELD) as *const f32
}
