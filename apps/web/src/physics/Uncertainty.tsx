import { useState } from 'react'
import { Controls, type ChapterProps } from '../math/shared'
import { Fact, Guide, Source } from './Guide'
import { useLaboratory } from './fieldScene'
import { initialQuantum, orbitalLabel, quantum, secondState } from './uncertaintyScenes'

const names = ['Double slit', 'Wave function', 'Tunnelling', 'Orbitals']
const tex = String.raw
export default function Uncertainty(props: ChapterProps) {
  const [v, set] = useState(initialQuantum)
  const change = (p: Partial<typeof v>) => set((old) => ({ ...old, ...p }))
  const { viewport, picker, guidePicker, stage } = useLaboratory(props, v, names, quantum, 'uncertainty')
  function range(label: string, key: keyof typeof v, min: number, max: number, step: number) {
    return (
      <label>
        {label} · {v[key]}
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number(v[key])}
          onChange={(e) => change({ [key]: +e.target.value })}
        />
      </label>
    )
  }
  const [n, l, m] = secondState(v.n, v.l, v.m)
  return (
    <>
      {viewport}
      <Controls>
        {picker}
        {stage === 0 && (
          <>
            {range('Slit separation', 'separation', 0.5, 2.5, 0.01)}
            {range('Wavelength', 'wavelength', 0.04, 0.22, 0.001)}
            <button aria-pressed={v.detector} onClick={() => change({ detector: !v.detector })}>
              Which-path detector · {v.detector ? 'On' : 'Off'}
            </button>
            <div className="math-row">
              <button onClick={() => change({ firing: !v.firing })}>
                {v.firing ? 'Stop stream' : 'Start stream'}
              </button>
              <button onClick={() => change({ reset: v.reset + 1, firing: false })}>Clear screen</button>
            </div>
            <div className="math-row">
              <button onClick={() => change({ impulse: v.impulse + 1, firing: false })}>
                Fire one electron
              </button>
              <button onClick={() => change({ impulse: v.impulse + 500 })}>Fire 500</button>
            </div>
            <small>
              Each hit is one sampled detection. Compare a fresh screen with and without a path record.
            </small>
          </>
        )}
        {stage === 1 && (
          <>
            {range('Relative phase', 'phase', -3.14, 3.14, 0.01)}
            {range('Packet width', 'width', 0.62, 1.8, 0.01)}
            {range('Wave number', 'waveK', 1.1, 4, 0.1)}
            <small>
              The height shows amplitude. Shift the phase by π to turn the central crest into a node.
            </small>
          </>
        )}
        {stage === 2 && (
          <>
            {range('Barrier height', 'height', 0, 7, 0.05)}
            {range('Barrier width', 'barrier', 0.25, 4, 0.125)}
            {range('Mean momentum', 'k', 1.5, 3, 0.05)}
            <button onClick={() => change({ reset: v.reset + 1 })}>Launch packet</button>
            <small>
              Compare mean energy with the barrier height. The percentage integrates probability beyond its
              far edge.
            </small>
          </>
        )}
        {stage === 3 && (
          <>
            <label>
              Principal n
              <select value={v.n} onChange={(e) => change({ n: +e.target.value, l: 0, m: 0 })}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Angular ℓ
              <select value={v.l} onChange={(e) => change({ l: +e.target.value, m: 0 })}>
                {Array.from({ length: v.n }, (_, l) => (
                  <option key={l} value={l}>
                    {l} · {'spdf'[l]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Real basis m
              <select value={v.m} onChange={(e) => change({ m: +e.target.value })}>
                {Array.from({ length: v.l * 2 + 1 }, (_, i) => (
                  <option key={i}>{i - v.l}</option>
                ))}
              </select>
            </label>
            {range('Mixing angle fraction', 'mix', 0, 1, 0.01)}
            <small>
              Mix {orbitalLabel(v.n, v.l, v.m)} with {orbitalLabel(n, l, m)}. Halfway gives equal weights.
              Drag the cloud to see the nodal surfaces edge-on.
            </small>
          </>
        )}
        <button onClick={() => set({ ...initialQuantum, reset: v.reset + 1 })}>Reset experiment</button>
      </Controls>
      <Guide>
        {guidePicker}
        {stage === 0 && (
          <>
            <Fact
              title="One hit at a time"
              equation={tex`P(u)\propto\mathrm{sinc}^2\!\left(\frac{\pi a u}{\lambda}\right)\left(1+V\cos\frac{2\pi d u}{\lambda}\right)`}
            >
              A screen records localized electron hits. Their distribution carries the signature of two
              coherent alternatives. The bands grow closer when the slit spacing d increases. Each slit has
              width a. The horizontal coordinate is u = sin θ.
            </Fact>
            <Fact title="What path information changes">
              The blue arcs illustrate phase fronts. They do not assign an electron a path. An ideal path
              record makes the alternatives distinguishable, taking visibility V from one to zero. The
              single-slit envelope remains. The model uses far-field diffraction with a finite angular window
              and illustrative vertical spread.
            </Fact>
            <Source href="https://www.youtube.com/watch?v=geKBtyDcZZY">
              Watch · MIT’s two-slit experiment
            </Source>
            <Source href="https://www.feynmanlectures.caltech.edu/III_01.html">
              Feynman · Quantum behavior
            </Source>
          </>
        )}
        {stage === 1 && (
          <>
            <Fact
              title="Color carries the missing angle"
              equation={tex`i\hbar\partial_t\Psi=-\tfrac{\hbar^2}{2m}\nabla^2\Psi`}
            >
              Two freely spreading Gaussian packets cross on a plane. Height encodes |Ψ|, hue encodes the
              complex phase. A position measurement samples |Ψ|². Opposite phases can cancel even where both
              packets are individually large.
            </Fact>
            <Fact title="A reversible sweep">
              This view evaluates the analytic free-particle solution with ħ and mass set to one. It sweeps
              time forward and backward to replay the crossing. A common vertical scale emphasizes
              interference. WebGPU evaluates the grid when available, with a CPU fallback.
            </Fact>
            <Source href="https://www.feynmanlectures.caltech.edu/III_03.html">
              Feynman · Probability amplitudes
            </Source>
          </>
        )}
        {stage === 2 && (
          <>
            <Fact title="A forbidden region" equation={tex`\kappa=\sqrt{2m(V_0-E)}/\hbar\quad(E<V_0)`}>
              The translucent wall is a square potential. Purple and cyan show the magnitude of the same wave
              on either side. A component below the barrier has an evanescent solution inside it. A finite
              width can leave nonzero amplitude on the far side.
            </Fact>
            <Fact
              title="Where the probability went"
              equation={tex`P_{\rm right}(t)=\int_{a/2}^\infty |\Psi(x,t)|^2\,dx`}
            >
              A one-dimensional Crank–Nicolson solver evolves a Gaussian packet in units ħ = m = 1. The
              display gives it depth for visibility. The packet has an energy spread, so some components may
              already exceed the barrier. Replay begins before the center reaches a box edge.
            </Fact>
            <Source href="https://openstax.org/books/university-physics-volume-3/pages/7-6-the-quantum-tunneling-of-particles-through-potential-barriers">
              OpenStax · Quantum tunnelling
            </Source>
          </>
        )}
        {stage === 3 && (
          <>
            <Fact
              title="A cloud of possible detections"
              equation={tex`\Psi_{n\ell m}(r,\theta,\phi)=R_{n\ell}(r)Y_{\ell m}(\theta,\phi)`}
            >
              Dots accumulate into a volume weighted by hydrogen’s probability density. Dark gaps mark nodes.
              Blue and violet distinguish opposite signs of the displayed real component. Rotating the model
              changes the viewpoint.
            </Fact>
            <Fact
              title="Blend amplitudes before squaring"
              equation={tex`\Psi=\cos\alpha\,\Psi_1+\sin\alpha\,e^{-i\Delta E t/\hbar}\Psi_2`}
            >
              The angular functions are real combinations of ±m states. Positive and negative labels
              distinguish cosine and sine orientations. Equal-energy states keep a fixed interference pattern.
              The 1s and 2p pair changes relative phase. Finite radius, rescaling and brightness compression
              keep the lobes visible.
            </Fact>
            <Source href="https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom">
              OpenStax · The hydrogen atom
            </Source>
          </>
        )}
        <Fact title="Schrödinger’s equation" equation={tex`i\hbar\frac{\partial\Psi}{\partial t}=\hat H\Psi`}>
          Between measurements the Hamiltonian Ĥ, the operator for total energy, determines how the complex
          amplitude Ψ changes. A free particle has kinetic energy alone. A barrier adds potential energy. In
          hydrogen the electron feels the Coulomb attraction of the proton.
        </Fact>
      </Guide>
    </>
  )
}
