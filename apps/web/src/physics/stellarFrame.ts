// Floating-point radiance is tone mapped by the fragment shader, at the end
// of the ray. No intermediate path samples pass through an 8-bit color buffer.
export function fullscreen(canvas: HTMLCanvasElement, source: string) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  const vertex = `#version 300 es
 void main(){
    vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
    gl_Position=vec4(p*2.-1.,.0,1.);
 }`
  const fragment =
    `#version 300 es
 precision highp float;
 out vec4 colorOutput;
 #define gl_FragColor colorOutput
 ` + source
  for (const [stage, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(stage)
    if (!shader) {
      gl.deleteProgram(program)
      return
    }
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const uniforms = new Map<string, WebGLUniformLocation | null>()
  const resolution = gl.getUniformLocation(program, 'resolution')
  let budget = 640000
  return {
    draw(params: Record<string, number>, elapsed: number, still: boolean) {
      if (elapsed > 0.085) budget = Math.max(144000, budget * 0.9)
      else if (elapsed < 0.04 && elapsed > 0) budget = Math.min(1260000, budget * 1.023)
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      const scale = Math.min(devicePixelRatio, 2, Math.sqrt((still ? 2_100_000 : budget) / (w * h)))
      // Quantization prevents continual resizing as the budget converges.
      const width = Math.max(32, Math.round((w * scale) / 32) * 32)
      const height = Math.max(1, Math.round((h * width) / w))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
      gl.uniform2f(resolution, width, height)
      for (const [key, val] of Object.entries(params)) {
        if (!uniforms.has(key)) uniforms.set(key, gl.getUniformLocation(program, key))
        gl.uniform1f(uniforms.get(key)!, val)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.useProgram(null)
      gl.deleteProgram(program)
    },
  }
}
export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
export const ease = (value: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(value))
export function overlay(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const ratio = Math.min(2, devicePixelRatio, Math.sqrt(2100000 / (w * h)))
  const width = Math.round(w * ratio),
    height = Math.round(h * ratio)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, w, h)
  return { ctx, w, h }
}
