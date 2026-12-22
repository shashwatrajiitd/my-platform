import ProofUpdate from './ProofUpdate'
import { useEffect, useRef, useState } from 'react'
import { Formula } from './Formula'
import { ArrowUpRight } from 'lucide-react'
import { chapters, number } from './chapters'
import { frames } from '@/play/hooks'
const tex = String.raw
type Step = [title: string, body: string, eq: string, conclusion: string]
const notes: Step[][] = [
  [
    [
      'Follow one point',
      'Choose a complex number c. Start at zero and repeat the same two operations, squaring the current point and adding c.',
      tex`z_0=0,\qquad z_{n+1}=z_n^2+c`,
      'At c = −1 the orbit alternates between 0 and −1. At c = 1 the orbit runs 0, 1, 2, 5, 26, … and escapes.',
    ],
    [
      'Color the boundary',
      'The Mandelbrot set collects values of c with a bounded orbit. For this starting point, crossing radius two guarantees escape.',
      tex`|z_n|>2\implies |z_m|\to\infty`,
      'The color records how long escape takes. A finite iteration limit leaves some slow escapes unresolved. Zooming reveals related shapes at many scales.',
    ],
    [
      'Swap the question',
      'Freeze c and vary the starting point instead. The starting points that stay bounded form the filled Julia set.',
      tex`K_c=\{z_0:\sup_n |z_n|<\infty\}`,
      'Its boundary is the Julia set. Move across the Julia view and watch one parameter reshape the entire boundary.',
    ],
    [
      'Zoom past rounding',
      'For a pixel near a high-precision reference orbit Z, write z = Z + δ and c = C + ε. Expand the square and cancel the reference terms.',
      tex`\delta_{n+1}=2Z_n\delta_n+\delta_n^2+\varepsilon`,
      'Small differences remain distinguishable long after two nearby coordinates would round to the same GPU value.',
    ],
    [
      'Give the orbit depth',
      'The Mandelbulb replaces complex squaring with a power rule in spherical coordinates. Raise the radius and multiply both angles.',
      tex`(r,\theta,\phi)\mapsto(r^p,p\theta,p\phi)`,
      'After adding the spatial offset, iterate again. A distance estimate lets each camera ray approach the surface in steps. This is a distinct three-dimensional construction.',
    ],
  ],
  [
    [
      'Cross out the composites',
      'Every composite integer has a factor at most its square root. Circle the next surviving number p and remove its multiples starting at p squared.',
      tex`n=ab,\ a\le b\implies a\le \sqrt n`,
      'Smaller multiples of p already had smaller factors. Once p² exceeds the last number, all remaining integers above 1 are prime.',
    ],
    [
      'Bend the number line',
      'Wind the integers around a square grid. Each ring adds eight more cells than the one before it. Its final corner follows a quadratic rule.',
      tex`1+8\sum_{j=1}^{k}j=(2k+1)^2`,
      'Other diagonals follow other quadratics. Some contain many primes in a finite window. A bright diagonal alone gives no proof about what happens farther out.',
    ],
    [
      'From primes to waves',
      'Every integer factors uniquely into prime powers. Choose one term from each geometric series 1 + p⁻ˢ + p⁻²ˢ + … and every integer appears once.',
      tex`\begin{aligned}\zeta(s)&=\sum_{n=1}^{\infty}n^{-s}\\&=\prod_{p\;\mathrm{prime}}(1-p^{-s})^{-1}\end{aligned}`,
      'Both expressions converge absolutely for Re(s) > 1. For s = σ + it, each term is an arrow of length n raised to −σ, turning through angle −t log n.',
    ],
    [
      'Read the landscape',
      'Analytic continuation uniquely extends zeta beyond the series’ region of convergence. It has a simple pole at 1. Elsewhere each input point gives an arrow in the output plane.',
      tex`\zeta(s)=\underbrace{r}_{\text{height}}\, e^{i\overbrace{\theta}^{\text{hue}}}`,
      'The landscape compresses large magnitudes. Follow the color around a simple zero. The arrow makes a full turn as its length falls toward zero at the center.',
    ],
    [
      'Find a vanishing arrow',
      'Move up the line s = ½ + it. Watch the corresponding point on the output plane pass through the origin near t = 14.134725.',
      tex`\zeta(\rho)=0,\quad 0<\Re\rho<1\\[4pt]\boxed{\Re\rho\;\overset{?}{=}\;\tfrac12}`,
      'The Riemann hypothesis says this holds for every nontrivial zero. Computations check finite ranges. A proof must cover them all.',
    ],
    [
      'Listen to the zeros',
      'Let ψ(x) jump by log p at every prime power pᵏ. The midpoint value ψ₀ at each jump is the target. Subtract x to expose the fluctuations.',
      tex`\begin{aligned}\psi_0(x)-x={}&-\sum_{\rho}\frac{x^\rho}{\rho}\\&-\log(2\pi)\\&-\tfrac12\log(1-x^{-2})\end{aligned}`,
      'For x > 1, sum nontrivial zeros symmetrically by height. Each conjugate pair contributes a real oscillation in log x. Add more pairs to resolve the jumps. A finite sum can overshoot, so local error need not decrease at every step.',
    ],
  ],
  [
    [
      'Two nearby paths',
      'The Lorenz system ties three rates of change together. Products such as xz make the equations nonlinear.',
      tex`\begin{aligned}\dot{x}&=\sigma(y-x)\\\dot{y}&=x(\rho-z)-y\\\dot{z}&=xy-\beta z\end{aligned}`,
      'Begin at two nearby points with the same parameters. Each has a unique local velocity, so the initial paths can be nearly indistinguishable.',
    ],
    [
      'Measure separation',
      'Subtract the two velocity equations. For small offsets δ, the first derivative matrix of the flow gives the leading change.',
      tex`\dot\delta\approx Df(x)\delta,\quad d=\|\delta\|`,
      'Repeated stretching can amplify the initial separation by orders of magnitude. The folding of the flow keeps these paths in a bounded region.',
    ],
    [
      'Take a numerical step',
      'Runge–Kutta samples the slope at the start, twice near the middle and once at the end of a short step h.',
      tex`\Delta x\approx\tfrac h6(k_1+2k_2+2k_3+k_4)`,
      'A small step controls local error. Sensitive dependence still limits how long two numerical predictions agree point for point.',
    ],
    [
      'Look for the attractor',
      'A trajectory records one history. A cloud of trajectories reveals the geometry they approach. For the Lorenz field the divergence is constant.',
      tex`\nabla\cdot f=-\sigma-1-\beta`,
      'With positive parameters, small volumes contract even as some directions stretch. Switch systems to see other ways a flow can fold.',
    ],
  ],
  [
    [
      'Turn a stroke into a signal',
      'Sample a closed path at equal distances. Read the horizontal coordinate as the real part and the vertical coordinate as the imaginary part.',
      tex`f(t)=x(t)+iy(t)`,
      'A single counterclockwise circle is eⁱᵗ. Its real and imaginary parts are cosine and sine. Negative frequencies reverse the direction.',
    ],
    [
      'Isolate a rotation',
      'Multiply by a backward rotation at frequency n. That component stops turning. Every other integer frequency averages to zero over one full turn.',
      tex`c_n=\frac1{2\pi}\int_0^{2\pi} f(t)e^{-int}\,dt`,
      'The length of cₙ is the radius of a circle. Its argument is the starting angle. Try isolating the largest circle in Explore.',
    ],
    [
      'Reassemble the path',
      'Place each rotating vector at the previous tip. The sum of those vectors is the final pen position.',
      tex`f(t)=\sum_{n=-\infty}^{\infty}c_n e^{int}`,
      'Here a fast Fourier transform finds 512 coefficients. Adding their nonconstant components in order of amplitude restores smaller details of the sampled line.',
    ],
    [
      'Hear the same idea',
      'For a sound, plot pressure over time. The Fourier transform expresses the signal in terms of continuous frequencies.',
      tex`\widehat f(\nu)=\int_{-\infty}^{\infty} f(t)e^{-2\pi i\nu t}\,dt`,
      'The audio analyzer works on a short window of samples. In Frequency, change a harmonic and listen for the change in tone. Switch to Time to see the resulting waveform.',
    ],
  ],
  [
    [
      'Extrude a dimension',
      'Copy each vertex into a new independent direction. Keep both sets of edges and join corresponding vertices.',
      tex`V_{d+1}=2V_d,\quad E_{d+1}=2E_d+V_d`,
      'Start with one point and no edges. Four steps produce a tesseract with 16 vertices and 32 edges.',
    ],
    [
      'Rotate in a plane',
      'A 4D rotation mixes any two coordinates. For example, rotate x and w while leaving y and z unchanged.',
      tex`\begin{bmatrix}x'\\w'\end{bmatrix}=\begin{bmatrix}\cos t&-\sin t\\\sin t&\cos t\end{bmatrix}\begin{bmatrix}x\\w\end{bmatrix}`,
      'Four axes give six coordinate planes. Projecting onto three axes can make a rigid rotation look like a changing shape.',
    ],
    [
      'Slice a hypersphere',
      'Fix the fourth coordinate w = a on the unit three-sphere. Rearrange the remaining terms.',
      tex`x^2+y^2+z^2=1-a^2`,
      'The slice emerges as a point, expands to a sphere of radius one and shrinks again. Outside |a| ≤ 1, the slice is empty.',
    ],
    [
      'Follow a Hopf fiber',
      'Write a point on the three-sphere as two complex numbers of total squared length one. Rotating both by the same angle leaves their ratio unchanged.',
      tex`(z_1,z_2)\mapsto(e^{it}z_1,e^{it}z_2)`,
      'Each orbit is a circle. Stereographic projection maps (x, y, z, w) to (x, y, z) divided by 1 − w. The projected circles weave through one another.',
    ],
    [
      'Trace a Klein bottle',
      'Join one pair of opposite edges of a rectangle directly. Reverse the orientation before joining the other pair.',
      tex`(0,v)\sim(1,1-v)`,
      'A local normal can return reversed. A smooth immersion in three dimensions crosses itself, while an embedding in four dimensions can avoid this intersection.',
    ],
  ],
  [
    [
      'Start with a disturbance',
      'Two concentrations u and v spread at different rates. A Laplacian compares each point with its surroundings.',
      tex`\partial_t u=D_u\nabla^2 u`,
      'A high spot tends to flatten as material spreads. Paint a patch of v on the field to introduce an imbalance.',
    ],
    [
      'Let the chemicals react',
      'In the Gray–Scott model, one unit of U and two of V become three of V. Mass action gives a reaction rate proportional to uv².',
      tex`U+2V\longrightarrow 3V`,
      'One reaction removes one U and adds one V. A location with more V converts U more rapidly until the supply runs low.',
    ],
    [
      'Balance gain and loss',
      'The feed F replenishes U, while dilution and the kill rate k remove V. Add diffusion and reaction to account for each change.',
      tex`\begin{aligned}u_t &= D_u\nabla^2u - uv^2\\&\quad + F(1-u)\\v_t &=D_v\nabla^2v + uv^2\\&\quad -(F+k)v\end{aligned}`,
      'The two reaction terms cancel in the sum u + v. Feed and removal can still change the total.',
    ],
    [
      'Watch a pattern form',
      'Compare diffusion, local growth and depletion. Repeating these local updates can yield a stripe, a spot or a traveling wave.',
      tex`u_{t+\Delta t}\approx u_t+\Delta t\,f(u_t,v_t)`,
      'Turing showed that diffusion can destabilize a uniform state. Gray–Scott also exhibits patterns driven by finite disturbances. These patterns give a simplified model of morphogenesis.',
    ],
  ],
]
const refs = [
  [['Perturbation and deep zoom', 'https://mathr.co.uk/blog/2021-05-14_deep_zoom_theory_and_practice.html']],
  [
    [
      'The conjecture · Clay Mathematics Institute',
      'https://www.claymath.org/millennium/riemann-hypothesis/',
    ],
    ['Analytic continuation · NIST', 'https://dlmf.nist.gov/25.2'],
    ['The critical strip · NIST', 'https://dlmf.nist.gov/25.10'],
    ['Explicit formula · MathWorld', 'https://mathworld.wolfram.com/ExplicitFormula.html'],
    ['Zero ordinates · LMFDB', 'https://www.lmfdb.org/zeros/zeta/'],
    ['Visual inspiration · 3Blue1Brown', 'https://www.3blue1brown.com/lessons/zeta'],
  ],
  [['Lorenz equations · MathWorld', 'https://mathworld.wolfram.com/LorenzEquations.html']],
  [
    ['Fourier series · NIST', 'https://dlmf.nist.gov/1.8'],
    ['Rotating vectors · 3Blue1Brown', 'https://www.3blue1brown.com/lessons/fourier-series'],
  ],
  [
    [
      'An introduction to the Hopf fibration · Lyons',
      'https://nilesjohnson.net/hopf-articles/Lyons_Elem-intro-Hopf-fibration.pdf',
    ],
  ],
  [
    [
      'Gray–Scott model · Stanford',
      'https://web.stanford.edu/class/cs279/lectures/lecture10-annotated.pdf#page=34',
    ],
  ],
]
const keys = [
  tex`z \mapsto z^2+c`,
  tex`s \mapsto \zeta(s)`,
  tex`d(t)=\|x_1(t)-x_2(t)\|`,
  tex`f(t)=\sum_n c_n e^{int}`,
  tex`x^2+y^2+z^2+w^2=1`,
  tex`u+2v\longrightarrow3v`,
]
const primeKeys = [
  tex`p,2p,3p,\ldots`,
  tex`1,9,25,49,81,\ldots`,
  tex`s=\tfrac12+it\mapsto\zeta(s)`,
  tex`\zeta(s)=|\zeta(s)|e^{i\theta}`,
  tex`\Re(\rho)=\tfrac12`,
  tex`\psi_0(x)-x`,
]
const watches = [
  ['LqbZpur38nw', '3Blue1Brown', 'Beyond the Mandelbrot set'],
  ['sD0NjbwqlYw', '3Blue1Brown', 'Visualizing the zeta function'],
  ['fDek6cYijxI', 'Chaos theory', 'The science of the butterfly effect'],
  ['r6sGWTCMz2k', '3Blue1Brown', 'From heat flow to drawing with circles'],
  ['QXDQsmL-8Us', 'Niles Johnson', 'Visualizations of the Hopf fibration'],
  ['alH3yc6tX98', 'MinuteEarth', 'How animals get their patterns'],
]

const primeGuide = [
  'Gold numbers are prime. On each pass, watch a group of blue numbers disappear. They all share the same smallest prime factor. For example, 9 and 15 vanish together when the sieve reaches 3.',
  'The same counting sequence now turns left at successive corners. Follow the blue diagonal and compare the gold primes with the dark gaps.',
  'Follow the moving point on the input line. The matching output is a complex number. When its tip reaches the origin, both real and imaginary parts vanish. The color map then packs this information into one plane.',
  'Each point on the floor represents a complex input s. Height encodes the size of ζ(s) and color encodes the angle of the output arrow. Find the dark valleys where a full color wheel meets.',
  'The luminous track runs down the center of the critical strip. Each marked valley is a known zero on the line. The hypothesis puts every nontrivial zero on this track.',
  'The blue staircase counts prime powers with logarithmic weights and removes the trend x. The gold wave adds the contribution of each conjugate pair. Look for sharper turns near each jump as the sum grows.',
]
function liveGuide(index: number, line: string, step: number) {
  if (index === 1) return primeGuide[step]
  if (index === 0) {
    if (line.startsWith('Julia'))
      return 'Now each pixel supplies a different starting point. The value of c shown below the image is shared by all the orbits. Watch neighboring filaments reconnect as c changes.'
    if (line.startsWith('Mandelbulb'))
      return 'The flat boundary has become a different, spatial fractal. Each ridge is a surface found by marching a ray toward it. The power controls how many lobes appear around the center.'
    return 'Each pixel is one possible value of c. Black points have stayed bounded through every step tested. Bright bands mark nearby points that escape at similar times. Watch the boundary repeat at smaller scales.'
  }
  if (index === 2)
    return 'The two lights are solutions of the same equations. Their trails record recent positions. The number after Δ measures separation in three dimensions, even when the camera makes the paths look close together.'
  if (index === 3)
    return 'The large circles carry the broad sweep of the lettering. Each smaller arm adds a faster correction. Follow the bright tip and compare the gold reconstruction with the faint reference stroke.'
  if (index === 4) {
    if (line.startsWith('Hopf'))
      return 'Each colored loop represents a separate circle on the three-sphere. The loops link in pairs. Looking through the hollow center reveals the nested tori they form together.'
    if (line.startsWith('Klein'))
      return 'Track the glass neck through the side wall. Two patches share a position in this 3D view, but they are distinct points on the abstract surface.'
    if (line.startsWith('S³'))
      return 'The visible sphere is a slice at one value of w. Compare its radius with the number below the image. Its widest point occurs exactly at w = 0.'
    if (line.startsWith('Tesseract'))
      return 'An inner cube and an outer cube share eight connecting edges. Their apparent sizes change because one cube is closer to the 4D viewpoint.'
    return 'A second copy of the shape slides out along a new direction. New edges connect matching vertices. Count the corners each time the motion finishes.'
  }
  return 'A small patch of the second chemical grows and splits as the first chemical is depleted. Relief and reflected light make concentration changes visible. Follow the ends of a dividing spot rather than the highlights.'
}

function Reading({ index, step }: { index: number; step: number }) {
  const [line, change] = useState('')
  useEffect(() => {
    if (index !== 0 && index !== 4) return
    const node = document.querySelector('.math-view')
    if (!node) return
    function read() {
      const next = node?.querySelector('.math-caption')?.textContent?.split('/')[0].trim() ?? ''
      change(next)
    }
    const observer = new MutationObserver(read)
    read()
    observer.observe(node, { subtree: true, characterData: true, childList: true })
    return () => observer.disconnect()
  }, [index])
  const [id, author, title] = watches[index]
  return (
    <div className="mx-reading">
      <h3>What you’re seeing</h3>
      <p key={line + step}>{liveGuide(index, line, step)}</p>
      <Formula source={index === 1 ? primeKeys[step] : keys[index]} />
      <a className="mx-watch" target="_blank" rel="noreferrer" href={'https://www.youtube.com/watch?v=' + id}>
        <span>
          <small>Watch · {author}</small>
          {title}
        </span>
        <ArrowUpRight size={17} />
      </a>
    </div>
  )
}

export default function Lesson({ index, paused }: { index: number; paused: boolean }) {
  const [focus, pick] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const steps = notes[index]
  useEffect(() => {
    if (index !== 1) return
    const event = (e: Event) => pick((e as CustomEvent<number>).detail)
    window.addEventListener('mx-order', event)
    const el = document.querySelector<HTMLButtonElement>('.order-dock [aria-pressed=true]')
    if (el && Number(el.textContent) > 0) pick(Number(el.textContent) - 1)
    return () => window.removeEventListener('mx-order', event)
  }, [index])
  useEffect(() => {
    const dot = root.current?.querySelector<HTMLElement>('.mx-wave')
    if (!dot || paused) return
    return frames((t) => dot.style.setProperty('--arc', String(100 * (1 - ((t / 5) % 1)))))
  }, [paused])
  return (
    <div className="mx-lesson" ref={root}>
      <p className="math-kicker">Understand / {number(index)}</p>
      <h2>{chapters[index].story}</h2>
      {index === 1 && <ProofUpdate />}
      <Reading index={index} step={focus} />
      <svg className="mx-wave" viewBox="0 0 300 35" aria-hidden="true">
        <path
          pathLength={100}
          stroke="var(--tint)"
          strokeDasharray="100"
          strokeDashoffset="var(--arc,0)"
          fill="none"
          d="M0 17 Q15 17 30 14 T60 17 C75 33 82 2 94 17 S117 31 124 17 S138 -13 151 17 S175 34 185 17 S203 0 216 17 Q223 24 240 17 T270 17 T300 17"
        />
      </svg>
      <p className="mx-question">{chapters[index].question}</p>
      {index === 1 && (
        <div className="mx-lesson-steps" aria-label="Formula steps">
          {steps.map(([title], i) => (
            <button
              key={title}
              aria-label={title}
              aria-pressed={focus === i}
              onClick={() => {
                pick(i)
                window.dispatchEvent(new CustomEvent('mx-stage', { detail: i }))
              }}
            >
              {number(i)}
            </button>
          ))}
        </div>
      )}
      {steps.map(([title, body, eq, end], i) =>
        index === 1 && focus !== i ? null : (
          <section key={i} className="mx-proof">
            <h3>
              <span>{number(i)}</span>
              {title}
            </h3>
            <p>{body}</p>
            <Formula source={eq} />
            <p>{end}</p>
            {index === 1 && i === 2 && (
              <Formula source={tex`n^{-s}=n^{-\sigma} e^{-it\log n},\quad\sigma>1`} />
            )}
            {index === 1 && i === 5 && (
              <Formula source={tex`-2\Re\!\left(\frac{x^{1/2+i\gamma}}{1/2+i\gamma}\right)`} />
            )}
          </section>
        ),
      )}
      <div className="mx-references">
        <h3>Further reading</h3>
        {refs[index].map(([name, url]) => (
          <a key={name} href={url} target="_blank" rel="noreferrer">
            {name}
            <ArrowUpRight size={14} />
          </a>
        ))}
      </div>
    </div>
  )
}
