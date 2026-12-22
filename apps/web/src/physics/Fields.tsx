import { useState } from 'react'
import { Controls, type ChapterProps } from '../math/shared'
import { Fact, Guide, Source } from './Guide'
import { useLaboratory } from './fieldScene'
import { fieldExperiments, fieldsInitial } from './fieldsScenes'
import type { Charge } from './fieldsMath'

const names = ['Electric field', 'Magnetic field', 'Birth of light', 'Aurora', 'Solar loops']
const tex = String.raw

export default function Fields(props: ChapterProps) {
  const [v, set] = useState(fieldsInitial)
  const change = (p: Partial<typeof v>) => set((old) => ({ ...old, ...p }))
  const move = (index: number, charge: Charge) =>
    set((old) => ({ ...old, index, charges: old.charges.map((c, i) => (i === index ? charge : c)) }))
  const { viewport, picker, guidePicker, stage } = useLaboratory(
    props,
    { ...v, move },
    names,
    fieldExperiments,
    'fields',
  )
  function range(
    label: string,
    value: number,
    min: number,
    max: number,
    adjust: (x: number) => void,
    step = 0.05,
  ) {
    return (
      <label>
        {label} · {value.toFixed(2)}
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => adjust(+e.target.value)}
        />
      </label>
    )
  }
  const charge = v.charges[v.index]
  const edit = (p: Partial<Charge>) => move(v.index, { ...charge, ...p })
  return (
    <>
      {viewport}
      <Controls>
        {picker}
        {stage === 0 && (
          <>
            <small>
              Drag either charge. Drag empty space to orbit, then use depth to move a charge behind the other.
            </small>
            <div className="math-row">
              {['Charge A', 'Charge B'].map((label, i) => (
                <button key={label} aria-pressed={v.index === i} onClick={() => change({ index: i })}>
                  {label} {v.charges[i].q > 0 ? '＋' : '−'}
                </button>
              ))}
            </div>
            <div className="math-row">
              {[1, -1].map((sign) => (
                <button
                  key={sign}
                  aria-pressed={Math.sign(charge.q) === sign}
                  onClick={() => edit({ q: Math.abs(charge.q) * sign })}
                >
                  {sign > 0 ? 'Positive' : 'Negative'}
                </button>
              ))}
            </div>
            {range('Magnitude', Math.abs(charge.q), 0.2, 2, (q) => edit({ q: q * Math.sign(charge.q) }))}
            {range('Horizontal', charge.x, -2.4, 2.4, (x) => edit({ x }))}
            {range('Vertical', charge.y, -1.5, 1.5, (y) => edit({ y }))}
            {range('Depth', charge.z, -1.5, 1.5, (z) => edit({ z }))}
          </>
        )}
        {stage === 1 && (
          <>
            <div className="math-row">
              {['Bar magnet', 'Wire', 'Planet'].map((name, i) => (
                <button key={name} aria-pressed={v.magnet === i} onClick={() => change({ magnet: i })}>
                  {name}
                </button>
              ))}
            </div>
            {range('Field intensity', v.field, 0.25, 2, (field) => change({ field }))}
            <small>
              Strength changes the brightness. Circle the source to see how the field wraps around it.
            </small>
          </>
        )}
        {stage === 2 && (
          <>
            {range('Frequency in Hz', v.frequency, 0.4, 2, (frequency) => change({ frequency }), 0.01)}
            <small>
              Double the frequency. Between the source and the last arrow, count how many wavelengths fit.
              Drag the wave to see the two planes edge-on.
            </small>
          </>
        )}
        {stage === 3 && (
          <>
            {range('Solar wind intensity', v.wind, 0.1, 2, (wind) => change({ wind }))}
            <button
              aria-pressed={v.magnetosphere}
              onClick={() => change({ magnetosphere: !v.magnetosphere })}
            >
              {v.magnetosphere ? 'Hide' : 'Show'} magnetic field
            </button>
            <small>Look down on the pole and follow the auroral oval as it brightens and expands.</small>
          </>
        )}
        {stage === 4 && (
          <>
            <button onClick={() => change({ eject: v.eject + 1 })}>Trigger reconnection</button>
            <small>
              Track the two bright arches. When the field rearranges, small loops form beneath a single, wide
              arc.
            </small>
          </>
        )}
        <button onClick={() => set(fieldsInitial)}>Reset fields</button>
      </Controls>
      <Guide>
        {guidePicker}
        {stage === 0 && (
          <>
            <Fact
              title="A field at every point"
              equation={tex`\mathbf E(\mathbf r)=\frac{1}{4\pi\epsilon_0}\sum_i q_i\frac{\mathbf r-\mathbf r_i}{|\mathbf r-\mathbf r_i|^3}`}
            >
              A positive test charge feels a force along the tangent to a blue strand, away from a positive
              source and toward a negative one. The two contributions add as vectors. Flip the red charge to
              positive in Explore and a still point appears between equal charges.
            </Fact>
            <Fact
              title="How to read the light"
              equation={tex`\frac{d\mathbf r}{ds}=\frac{\mathbf E}{|\mathbf E|}`}
            >
              The renderer traces 2,048 paths with a midpoint integrator. It softens the field near each
              source and allocates more paths to the larger charge. Pulses indicate direction. Actual
              particles can take different paths.
            </Fact>
          </>
        )}
        {stage === 1 && (
          <>
            <Fact title="No isolated ends" equation={tex`\nabla\!\cdot\!\mathbf B=0\qquad r=r_0\sin^2\theta`}>
              Follow a loop from the red pole around the bar. It returns through the magnet. A tilted dipole
              gives a similar first approximation to Earth’s exterior field, with θ measured from the magnetic
              axis. Both use idealized dipole curves.
            </Fact>
            <Fact title="A different symmetry" equation={tex`B(r)=\frac{\mu_0 |I|}{2\pi r}`}>
              Switch to Wire in Explore. Curl your right fingers around a long straight conductor, thumb along
              the current. Your fingers trace the circles of its magnetic field. Their brightness scales with
              the chosen source strength.
            </Fact>
            <Source href="https://ocw.mit.edu/courses/res-6-001-electromagnetic-fields-and-energy-spring-2008/resources/chapter-1-4-1/">
              Watch MIT’s line current demonstration
            </Source>
          </>
        )}
        {stage === 2 && (
          <>
            <Fact title="An accelerating charge" equation={tex`E_y=E_0\sin[2\pi f(t-x/c)]\qquad \lambda=c/f`}>
              A charge oscillates vertically. A disturbance takes time to travel, so every arrow farther to
              the right shows an earlier phase. The outgoing wavefronts are strongest across the direction of
              acceleration.
            </Fact>
            <Fact
              title="Two fields, one wave"
              equation={tex`\mathbf B=\frac{1}{c}\hat{\mathbf x}\times\mathbf E\qquad\mathbf S=\frac{\mathbf E\times\mathbf B}{\mu_0}`}
            >
              The cyan electric field and violet magnetic field are perpendicular. Their cross product points
              along the energy flow. This is a normalized plane wave along one ray, with equal display lengths
              for E and cB and speed 2.2 scene units per second. Near fields and radial decay are omitted.
            </Fact>
            <Source href="https://www.feynmanlectures.caltech.edu/II_21.html">
              Feynman on charges and currents
            </Source>
          </>
        )}
        {stage === 3 && (
          <>
            <Fact
              title="From the wind to a polar oval"
              equation={tex`\mathbf F=q(\mathbf E+\mathbf v\times\mathbf B)`}
            >
              The solar wind flows around Earth’s magnetic shield. It transfers energy into the magnetosphere,
              where electric fields can accelerate electrons. The magnetic force bends their paths. Many
              spiral along field lines toward the poles.
            </Fact>
            <Fact title="The atmosphere answers" equation={tex`\Delta E=h\nu`}>
              Collisions excite atoms and molecules. When they lose energy as light, oxygen can shine green
              and nitrogen can glow violet. Five translucent, rippling layers suggest the northern oval.
              Altitude and brightness are exaggerated, and the wind paths are illustrative.
            </Fact>
            <Source href="https://science.nasa.gov/sun/auroras/">Explore NASA’s guide to auroras</Source>
          </>
        )}
        {stage === 4 && (
          <>
            <Fact title="A change of partners" equation={tex`u_B=\frac{|\mathbf B|^2}{2\mu_0}`}>
              Hot plasma outlines magnetic arches in the solar corona. When nearby magnetic fields reconnect,
              the endpoints of their field lines pair up differently. Part of the stored energy can become
              heat, fast particles and bulk motion.
            </Fact>
            <Fact title="Follow the footpoints">
              Find the narrow gap between the arches. After the flash, the outer footpoints share a long arch
              and the inner ones form a shorter loop. This animation illustrates a change in connectivity with
              prescribed curves and a procedural solar surface. It does not solve the plasma dynamics.
            </Fact>
            <Source href="https://svs.gsfc.nasa.gov/20069">
              Watch NASA’s magnetic reconnection animation
            </Source>
          </>
        )}
        <Fact
          title="Maxwell’s equations"
          equation={tex`\begin{aligned}
\nabla\cdot\mathbf E&=\frac{\rho}{\epsilon_0}\\
\nabla\cdot\mathbf B&=0\\
\nabla\times\mathbf E&=-\frac{\partial\mathbf B}{\partial t}\\
\nabla\times\mathbf B&=\mu_0\mathbf J+\mu_0\epsilon_0\frac{\partial\mathbf E}{\partial t}
\end{aligned}`}
        >
          Electric field lines can start or end on charge, with density ρ. Magnetic lines have no such
          endpoints. A changing magnetic field induces a circulating electric field. Current density J and a
          changing electric field generate magnetic circulation. Those last two laws explain how a wave can
          travel through empty space.
        </Fact>
        {stage < 3 && (
          <Source href="https://www.feynmanlectures.caltech.edu/II_18.html">
            Read Feynman on Maxwell’s equations
          </Source>
        )}
        <Source href="https://ocw.mit.edu/ans7870/8/8.02/videos/index.html">
          Watch MIT’s field visualizations
        </Source>
        {(stage === 1 || stage === 3) && (
          <Source href="https://www.solarsystemscope.com/textures/">
            Earth maps by Solar System Scope · CC BY 4.0
          </Source>
        )}
      </Guide>
    </>
  )
}
