// These are visual analogies. Each pair links to both full simulations.
export const connections = [
  [
    'waves',
    'Fourier series',
    'Quantum states',
    'harmony',
    'uncertainty',
    'A changing waveform opens into a sheet of complex amplitudes. Both can be built by adding waves, each with a different frequency and phase.',
  ],
  [
    'geometry',
    'Higher dimensions',
    'Curved spacetime',
    'dimensions',
    'singularity',
    'Watch a projected grid dip around a compact mass. The dip represents a change in geometry. Real spacetime curvature also affects the paths of light and the rates of clocks.',
  ],
  [
    'flow',
    'Strange attractors',
    'Solar plasma',
    'chaos',
    'fields',
    'The folds of a Lorenz attractor loosen into streams of plasma. The resemblance is visual. Solar plasma also responds to electric and magnetic fields.',
  ],
  [
    'pairs',
    'Complex numbers',
    'Orbiting black holes',
    'order',
    'ripples',
    'Two points turn about the origin of the complex plane. Give their separation a scale and let their orbit shrink as the pair radiates energy.',
  ],
  [
    'patterns',
    'Reaction–diffusion',
    'The cosmic web',
    'emergence',
    'cosmos',
    'A pattern on a chemical surface disperses into filaments of matter. On cosmic scales, gravity draws matter together.',
  ],
  [
    'intelligence',
    'The cosmic web',
    'Neural networks',
    'cosmos',
    'lab',
    'Filaments resolve into layers of connected neurons. Train a small classifier, or explore how I build AI systems.',
  ],
]
export const jump = (slug: string) => connections.findIndex((c) => c[3] === slug || c[4] === slug)
