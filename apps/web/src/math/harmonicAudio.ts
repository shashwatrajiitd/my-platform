export function instrument() {
  const audio = new AudioContext(),
    analyser = audio.createAnalyser(),
    bus = audio.createGain()
  analyser.fftSize = 2048
  analyser.smoothingTimeConstant = 0.58
  bus.gain.value = 0.067
  bus.connect(analyser)
  analyser.connect(audio.destination)
  const tones = Array.from({ length: 8 }, () => {
    const o = audio.createOscillator(),
      g = audio.createGain()
    g.gain.value = 0
    o.connect(g)
    g.connect(bus)
    o.start()
    return { o, g }
  })
  const buffer = new Uint8Array(analyser.frequencyBinCount)
  const focus = () => bus.gain.setTargetAtTime(document.hidden ? 0 : 0.067, audio.currentTime, 0.01)
  document.addEventListener('visibilitychange', focus)
  const opened = audio.resume()
  return {
    opened,
    levels() {
      analyser.getByteFrequencyData(buffer)
      return buffer
    },
    sampleRate: audio.sampleRate,
    update(hz: number, levels: number[]) {
      tones.forEach(({ o, g }, i) => {
        o.frequency.setTargetAtTime(hz * (i + 1), audio.currentTime, 0.012)
        g.gain.setTargetAtTime(levels[i], audio.currentTime, 0.015)
      })
    },
    stop() {
      document.removeEventListener('visibilitychange', focus)
      bus.gain.setTargetAtTime(0, audio.currentTime, 0.008)
      setTimeout(() => void audio.close().catch(() => {}), 60)
    },
  }
}

// Scrolling spectral history. Each update writes a fresh row into a ring texture.
export function spectrogram(c: HTMLCanvasElement) {
  const gl = c.getContext('webgl2', { alpha: true, antialias: false })
  if (!gl) return
  const program = gl.createProgram()!
  function shader(type: number, source: string) {
    const s = gl!.createShader(type)!
    gl!.shaderSource(s, source)
    gl!.compileShader(s)
    gl!.attachShader(program, s)
    gl!.deleteShader(s)
  }
  shader(
    gl.VERTEX_SHADER,
    `#version 300 es
 out vec2 uv;
 void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=q;gl_Position=vec4(q*2.-1.,0.,1.);}`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `#version 300 es
 precision highp float; in vec2 uv; uniform sampler2D history; uniform float row;
 out vec4 col;
 void main(){
   float x=(uv.x-.5)/.84+.5;
   float v=texture(history,vec2(x, row-uv.y)).r;
   float intensity=v*v*.56*(1.-uv.y);
   col=vec4(vec3(1.,.63,.18)*intensity,intensity);
 }`,
  )
  gl.linkProgram(program)
  gl.useProgram(program)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 128, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(256 * 128))
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  const u = gl.getUniformLocation(program, 'row')
  let i = 0
  c.width = 512
  c.height = 256
  gl.viewport(0, 0, 512, 256)
  return {
    render(buffer: Uint8Array<ArrayBuffer>) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i, 256, 1, gl.RED, gl.UNSIGNED_BYTE, buffer)
      gl.uniform1f(u, i / 128)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      i = (i + 1) % 128
    },
    dispose() {
      gl.deleteTexture(tex)
      gl.deleteProgram(program)
    },
  }
}
