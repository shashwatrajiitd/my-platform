import { fragment, vertex } from './infinityShaders'
import { referenceOrbit, perturb, offsetAtZoom } from './infinityOrbit'

export type View = {
  set: 'Mandelbrot' | 'Julia' | 'Mandelbulb'
  destination: number
  depth: number
  palette: number
  count: number
  power: number
  julia: [number, number]
  angles: [number, number]
  flight: number
  bulb: number
  transition: number
}
const orbits = [0, 1, 2].map(referenceOrbit)

export function startGL(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) return null
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return null
    }
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  const locations = new Map<string, WebGLUniformLocation | null>()
  function u(name: string) {
    if (!locations.has(name)) locations.set(name, gl!.getUniformLocation(program!, name))
    return locations.get(name)!
  }
  let active = -1
  return {
    draw(v: View, time: number) {
      const { out, center } = orbits[v.destination]
      if (active !== v.destination) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, out.length / 2, 1, 0, gl.RG, gl.FLOAT, out)
        active = v.destination
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(u('viewport'), canvas.width, canvas.height)
      gl.uniform1i(u('count'), v.count)
      gl.uniform1i(u('palette'), v.palette)
      gl.uniform2fv(u('delta'), offsetAtZoom(center, v.depth))
      gl.uniform2fv(u('julia'), v.julia)
      gl.uniform2fv(u('angles'), v.angles)
      gl.uniform1f(u('time'), time)
      gl.uniform1f(u('isJulia'), v.set === 'Julia' ? 1 : 0)
      gl.uniform1f(u('span'), 3.26 / 2 ** v.depth)
      for (const key of ['power', 'depth', 'flight', 'bulb', 'transition'] as const)
        gl.uniform1f(u(key), v[key])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.useProgram(null)
      gl.deleteProgram(program)
    },
  }
}

// Portable, deliberately lower resolution path for browsers without WebGL 2.
// It evaluates the same three fractals and keeps the controls live.
function cpuBulb(u: number, v: number, state: View) {
  const [az, el] = state.angles,
    { flight, power, count } = state
  const ca = Math.cos(az),
    sa = Math.sin(az),
    ce = Math.cos(el),
    se = Math.sin(el)
  const eye = 3.36 - flight * 1.92
  v += 0.18 * flight
  const size = Math.sqrt(1.15 * 1.15 + u * u + v * v)
  const dx = (-u * sa - v * ca * se - 1.15 * ca * ce) / size
  const dy = (u * ca - v * sa * se - 1.15 * sa * ce) / size
  const dz = (v * ce - 1.15 * se) / size
  let distance = eye - 1.26
  for (let i = 0; i < 48 && distance < eye + 1.3; i++) {
    const x = eye * ca * ce + distance * dx,
      y = eye * sa * ce + distance * dy,
      z = eye * se + distance * dz
    let a = x,
      b = y,
      c = z,
      r = Math.sqrt(x * x + y * y + z * z),
      dr = 1
    for (let k = 0; k < count && r < 3.9; k++) {
      const theta = power * Math.acos(c / Math.max(1e-8, r)),
        phi = power * Math.atan2(b, a),
        rr = r ** (power - 1)
      dr = power * rr * dr + 1
      a = rr * r * Math.cos(phi) * Math.sin(theta) + x
      b = rr * r * Math.sin(phi) * Math.sin(theta) + y
      c = rr * r * Math.cos(theta) + z
      r = Math.sqrt(a * a + b * b + c * c)
    }
    const stride = (0.5 * r * Math.log(Math.max(1e-8, r))) / dr
    if (stride < 0.0018) return 3 + Math.max(0, 22 - i * 0.65) - distance
    distance += stride * 0.87
  }
  return 0
}

export function drawCPU(ctx: CanvasRenderingContext2D, v: View, time: number) {
  const { width: w, height: h } = ctx.canvas
  const frame = ctx.createImageData(w, h),
    pixels = frame.data
  const { out, center } = orbits[v.destination]
  const [dx, dy] = offsetAtZoom(center, v.depth)
  const span = 3.26 / 2 ** v.depth
  for (let i = 0; i < w * h; i++) {
    const a = ((i % w) - 0.5 * w) / Math.min(w, h),
      b = (h * 0.5 - Math.floor(i / w)) / Math.min(w, h)
    let n = 0
    if (v.set === 'Mandelbulb') n = cpuBulb(a, b, v)
    else if (v.set === 'Mandelbrot') n = perturb(out, dx + a * span, dy + b * span, v.count)
    else {
      let x = a * span,
        y = b * span
      for (let j = 0; j < v.count; j++) {
        const nx = x * x - y * y + v.julia[0]
        y = 2 * x * y + v.julia[1]
        x = nx
        const r = x * x + y * y
        if (r > 64) {
          n = j + 2 - Math.log2(Math.log2(r) * 0.5)
          break
        }
      }
    }
    const f = Math.sqrt(Math.max(n, 0)) * 1.26 + v.palette * 1.5 + time * 0.17
    const glow = Math.max(0, Math.min(1, (n - 0.25) / 5)) * v.transition
    for (let k = 0; k < 3; k++) pixels[i * 4 + k] = glow * (133 + 120 * Math.cos(f + k * 1.8))
    pixels[i * 4 + 3] = 255
  }
  ctx.putImageData(frame, 0, 0)
}
