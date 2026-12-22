// Leading quadrupole radiation from a circular binary. The late plunge is
// a smooth illustrative bridge, not a numerical-relativity waveform.
export type Binary = { primary: number; secondary: number; start: number; spin: number }
export const defaultBinary: Binary = { primary: 36, secondary: 29, start: 12, spin: 0 }
const tau = 2 * Math.PI
export const solarTime = 4.92549095e-6
export const plungeAt = 0.73
export const peakAt = 0.81

export function waveform({ primary, secondary, start, spin }: Binary) {
  const total = primary + secondary
  const eta = (primary * secondary) / total ** 2
  const mt = solarTime * total
  const chirpMass = total * eta ** 0.6
  // A spin-dependent matching radius and estimated remnant, not a Kerr ISCO.
  const cut = 6 - 1.4 * spin
  const initial4 = start ** 4
  const inspiral = ((initial4 - cut ** 4) * 5 * mt) / (256 * eta)
  const plunge = 20 * mt
  const finalSpin = Math.max(0, Math.min(0.97, 2.72 * eta + 0.35 * spin))
  const finalMass = total * (1 - 0.2 * eta)
  const ringHz = (1.5251 - 1.1568 * (1 - finalSpin) ** 0.1292) / (tau * solarTime * finalMass)
  const quality = 0.7 + 1.4187 * (1 - finalSpin) ** -0.499
  const decay = quality / (Math.PI * ringHz)
  const ring = 7 * decay
  const duration = inspiral + plunge + ring
  const phaseAt = (r: number) => 0.52 + (start ** 2.5 - r ** 2.5) / (16 * eta)
  const f = (r: number) => 1 / (Math.PI * mt * r ** 1.5)
  const entry = phaseAt(cut),
    f0 = f(cut)
  const peakTime = inspiral + plunge
  const peakPhase = entry + tau * plunge * (f0 + ringHz) * 0.5
  function movieToTime(p: number) {
    if (p <= plungeAt) return (inspiral * p) / plungeAt
    if (p <= peakAt) return inspiral + (plunge * (p - plungeAt)) / (peakAt - plungeAt)
    return peakTime + (ring * (p - peakAt)) / (1 - peakAt)
  }
  function timeToMovie(t: number) {
    if (t <= inspiral) return (plungeAt * t) / inspiral
    if (t <= peakTime) return plungeAt + ((peakAt - plungeAt) * (t - inspiral)) / plunge
    return peakAt + ((1 - peakAt) * (t - peakTime)) / ring
  }
  function at(t: number) {
    let radius, phase, hz, envelope
    if (t < inspiral) {
      radius = (initial4 - (256 * eta * t) / (5 * mt)) ** 0.25
      phase = phaseAt(radius)
      hz = f(radius)
      envelope = (0.64 * cut) / radius
    } else if (t < peakTime) {
      const elapsed = t - inspiral,
        u = elapsed / plunge
      radius = cut * (1 - u * u * (3 - 2 * u))
      phase = entry + tau * elapsed * (f0 + 0.5 * u * (ringHz - f0))
      hz = f0 + u * (ringHz - f0)
      envelope = 0.64 + 0.36 * u
    } else {
      radius = 0
      hz = ringHz
      phase = peakPhase + tau * hz * (t - peakTime)
      envelope = Math.exp(-(t - peakTime) / decay)
    }
    return {
      radius,
      hz,
      phase,
      envelope,
      plus: envelope * Math.cos(phase),
      cross: envelope * Math.sin(phase),
    }
  }
  const frame = (p: number) => at(movieToTime(p))
  return {
    total,
    eta,
    chirpMass,
    finalMass,
    finalSpin,
    ringHz,
    decay,
    inspiral,
    peakTime,
    duration,
    frame,
    at,
    movieToTime,
    timeToMovie,
  }
}
export type Signal = ReturnType<typeof waveform>
export function response(h: { plus: number; cross: number }, angle: number, cross: boolean) {
  return cross ? h.cross * Math.sin((angle * Math.PI) / 90) : h.plus * Math.cos((angle * Math.PI) / 90)
}
export function samples(signal: Signal, rate: number, cross: boolean) {
  const size = Math.ceil(rate * signal.duration),
    result = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    const h = signal.at(i / rate)
    const fade = Math.min(1, i / (rate * 0.012), (size - i) / (rate * 0.005))
    result[i] = 0.5 * fade * (cross ? h.cross : h.plus)
  }
  return result
}
