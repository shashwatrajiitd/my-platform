'use client'

import { useEffect, useRef } from 'react'

const { PI, sin, cos } = Math
const tau = PI * 2
const white = '#f8fafb'
const muted = '#aab8cb'
const accents = ['#ff9364', '#59deff', '#d4a0ff', '#6de5bd', '#adacff', '#ff975c', '#66dadc', '#d7f578']

// All coordinates are in the same camera space. The diagrams use illustrative data only.
function draw(ctx: CanvasRenderingContext2D, index: number, step: number, t: number) {
  const ink = accents[index]
  function line(points: number[], color: string, width = 1, dashed = false) {
    ctx.beginPath()
    ctx.setLineDash(dashed ? [6, 7] : [])
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
    ctx.setLineDash([])
  }
  function rect(x: number, y: number, w: number, h: number, color: string, r = 10) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = color
    ctx.fill()
  }
  function card(x: number, y: number, w: number, h: number, color = ink) {
    const g = ctx.createLinearGradient(x, y, x + w * 0.6, y + h)
    g.addColorStop(0, '#303240')
    g.addColorStop(0.35, '#1b1d2a')
    g.addColorStop(1, '#0d0e17')
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 22)
    ctx.fillStyle = g
    ctx.fill()
    ctx.lineWidth = 1.4
    ctx.strokeStyle = color + '7a'
    ctx.stroke()
  }
  function dot(x: number, y: number, r: number, color: string, shine = false) {
    if (shine) {
      ctx.shadowBlur = 15
      ctx.shadowColor = color
    }
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
    ctx.shadowBlur = 0
  }
  function label(
    str: string,
    x: number,
    y: number,
    size = 19,
    color = white,
    align: CanvasTextAlign = 'center',
    display = false,
  ) {
    ctx.font = display ? '550 ' + size + 'px Display, sans-serif' : size + 'px Plex, monospace'
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(str, x, y)
  }
  function glow(x: number, y: number, radius: number, color: string) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = gradient
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  function circle(x: number, y: number, radius: number, color: string, width = 1) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, tau)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }

  if (index === 0) {
    // Each floor is a five-year age band, with the tracked generation in amber.
    for (let i = 0; i < 14; i++) {
      const y = 140 - i * 23
      const tracked = i === step * 4
      const radius = 174 - 6 * i + 9 * sin(i * 0.56 + 0.2 * t)
      const hue = tracked ? ink : '#9baad0'
      if (tracked) glow(0, y, radius, ink + '2b')
      for (let j = 0; j < 160; j++) {
        const a = (j / 160) * tau + t * 0.28 + i * 0.2
        const x = cos(a) * radius,
          py = y + sin(a) * radius * 0.23
        dot(x, py, (tracked ? 2.85 : 1.5) + sin(a) * 0.45, hue + (tracked ? 'ff' : sin(a) > 0 ? 'aa' : '44'))
        if (j % 8 === 0 && tracked) dot(x, py, 2.5, white, true)
      }
      if (tracked) {
        line([radius, y, 200, y, 225, y - 20, 260, y - 20], ink, 1.6)
        label('AGE ' + step * 20, 260, y - 37, 20, ink, 'right')
      }
    }
    label('ONE COHORT  /  +' + step * 20 + ' YEARS', 0, 222, 17, muted)
  } else if (index === 1) {
    const r = 181
    const orb = ctx.createRadialGradient(-75, -115, 5, 30, 48, 250)
    orb.addColorStop(0, '#15567a')
    orb.addColorStop(0.6, '#071c35')
    orb.addColorStop(1, '#040910')
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.fillStyle = orb
    ctx.fill()
    circle(0, 0, r, '#58dcffbc', 2)
    ctx.save()
    ctx.clip()
    ctx.rotate(-0.31)
    for (let i = -8; i <= 8; i++) {
      const y = Math.sin(i * 0.165) * r
      line([-r, y, r, y], '#aeecff32')
      const lon = (((i * PI) / 17 + t * 0.055 + PI / 2) % PI) - PI / 2
      const points = []
      for (let j = 0; j <= 64; j++) points.push(sin(lon) * r * sin((j * PI) / 64), r * cos((j * PI) / 64))
      line(points, '#aeecff3b')
    }
    if (step >= 1) {
      for (let i = 0; i < 1350; i++) {
        const a = i * 2.4 + sin(i * 45) * 0.2 + t * 0.2,
          d = i / 12
        const x = -47 + d * cos(a + d / 22),
          y = 21 + d * 0.69 * sin(a)
        dot(x, y, 2.3, i % 3 ? '#f19f476d' : '#ffda84ba')
      }
      circle(-47, 21, 90, '#ffbd6580')
    }
    ctx.restore()
    for (let i = 0; i < (step === 2 ? 4 : 1); i++) {
      ctx.save()
      ctx.rotate(-0.47 + i * 0.91)
      const points = []
      const sample = (p: number) => [280 * (p - 0.5), 43 - (160 - i * 20) * sin(p * PI)]
      for (let j = 0; j <= 65; j++) points.push(...sample(j / 65))
      const color = i ? '#bdefff' : '#ffb568'
      line(points, color, i ? 1.6 : 3)
      dot(-140, 43, 4, color)
      dot(140, 43, 4, color)
      const [x, y] = sample((t * 0.115 + i * 0.2 + 0.65) % 1)
      dot(x, y, 6, white, true)
      ctx.restore()
    }
    if (step === 2) {
      ctx.save()
      ctx.rotate(-0.44)
      ctx.beginPath()
      ctx.ellipse(0, 0, 254, 68, 0, 0, tau)
      ctx.strokeStyle = '#8bccffab'
      ctx.stroke()
      const angle = t * 0.3 + 0.54
      ctx.translate(254 * cos(angle), 68 * sin(angle))
      rect(-25, -6, 50, 12, '#85d6fd', 2)
      rect(-8, -10, 16, 20, white, 3)
      ctx.restore()
    }
    label(['FLIGHT 01', 'FLIGHT + WEATHER', '4 FLIGHTS + SATELLITE'][step], 0, 226, 17, ink)
  } else if (index === 2) {
    if (!step) {
      const sources = ['Orbital path', 'Lunar phases', 'Earth’s shadow']
      sources.forEach((name, i) => {
        const y = (i - 1) * 130
        card(-245, y - 35, 215, 70)
        label(name, -138, y, 23, white, 'center', true)
        const p = (t * 0.39 + i * 0.35) % 1
        line([-30, y, 110, 0], ink + '94', 2)
        dot(-30 + p * 140, y * (1 - p), 5, ink, true)
      })
      glow(159, 0, 110, ink + '74')
      dot(159, 0, 62, '#fbddae')
      dot(177, -12, 58, '#13111e')
      label('RESEARCH', 0, 218, 18, muted)
    } else {
      card(-190, -205, 380, 410)
      label(step === 1 ? 'DRAFT' : 'REVIEWED', -156, -164, 18, ink, 'left')
      glow(0, -46, 122, ink + '64')
      dot(0, -46, 72, '#f9c284')
      dot(27 * cos(t * 0.32), -58, 70, '#15121d')
      label('Lunar eclipse', -156, 66, 32, white, 'left', true)
      label('Earth’s shadow crosses the Moon.', -156, 107, 19, muted, 'left', true)
      if (step === 1) {
        label('“Best view in 100 years”', -156, 155, 20, '#ffb077', 'left')
        line([-156, 172, 126, 172], '#ffb077', 2, true)
      } else label('Unverified claim removed', -156, 155, 18, '#84f3c6', 'left')
    }
  } else if (index === 3) {
    if (step !== 2) {
      card(-202, -169, 404, 338)
      label(step ? 'MEAL LOG' : 'MESSAGE', -166, -127, 18, ink, 'left')
      label('12:30', 165, -127, 18, muted, 'right')
      if (step === 0) {
        rect(-145, -59, 313, 71, '#18544b', 22)
        label('Dal and rice for lunch', 11, -23, 25, white, 'center', true)
        rect(-165, 49, 109, 58, '#303144', 24)
        for (let i = 0; i < 3; i++) dot(-131 + 21 * i, 78 + 4 * sin(5 * t - i), 5, ink)
      } else {
        circle(-72, 16, 82, ink + '90', 3)
        dot(-72, 16, 73, '#f4ecdc')
        for (let i = 0; i < 520; i++) {
          const a = i * 2.4,
            radius = Math.sqrt(i / 520) * 66
          dot(
            -72 + cos(a) * radius,
            16 + sin(a) * radius,
            4,
            cos(a) > 0 ? (i % 4 ? '#eaa24d' : '#d68b36') : i % 4 ? '#fff9ed' : '#eae3d5',
          )
        }
        label('Lunch', 45, -28, 28, white, 'left', true)
        label('Dal', 45, 16, 21, muted, 'left')
        label('Rice', 45, 50, 21, muted, 'left')
      }
    } else {
      card(-236, -170, 472, 340)
      label('MEALS LOGGED  /  7 DAYS', 0, -124, 19, ink)
      ;[2, 3, 2, 1, 3, 2, 3].forEach((n, i) => {
        const x = -177 + 59 * i
        label('MTWTFSS'[i], x, 116, 19, muted)
        for (let j = 0; j < 3; j++) rect(x - 23, 39 - 53 * j, 46, 46, j < n ? ink : '#262d37', 11)
      })
    }
  } else if (index === 4) {
    for (let y = -120; y <= 120; y += 40) line([-246, y, 246, y], '#cadcff23')
    const data = (x: number) => {
      const p = (x / 120) * tau
      return 60 - 148 * Math.pow((1 - cos(p)) / 2, 4) - 9 * sin(p * 3) + 8 * sin(p * 5)
    }
    function wave(a: number, b: number) {
      const points = []
      for (let x = a; x <= b; x += 2) points.push(x - 240, data(x))
      return points
    }
    line(wave(0, 360), ink, 4)
    if (step > 0) {
      for (let i = 0; i < 3; i++) {
        const x = -180 + i * 120
        const end = step === 2 ? 180 : 60
        dot(x, -88, 6, white, true)
        circle(x, -88, 13 + 2 * cos(t * 3), ink)
        if (x === end) continue
        ctx.beginPath()
        ctx.moveTo(x, -88)
        ctx.quadraticCurveTo((x + end) / 2, -250 + 30 * i, end, -88)
        ctx.lineWidth = 2
        ctx.strokeStyle = ink + 'b8'
        ctx.stroke()
      }
    }
    if (step === 2) {
      rect(120, -120, 120, 240, '#ffa66510')
      line(wave(360, 480), '#ffb05c', 4, true)
      dot(180, -88, 7, '#ffb05c', true)
    }
    const x = (t * 69 + 211) % 360
    dot(x - 240, data(x), 5.5, white, true)
    label(
      ['OBSERVED SERIES', 'REPEATING PEAKS', 'DASHED  /  FORECAST'][step],
      0,
      170,
      19,
      step === 2 ? '#ffb05c' : muted,
    )
  } else {
    // Draw bevelled blocks with a shallow oblique projection.
    function chip(
      x: number,
      y: number,
      width: number,
      height: number,
      color: string,
      caption: string,
      size = 28,
    ) {
      for (let j = 15; j > 0; j--) rect(x + j * 0.62, y - j, width, height, color + '49', 9)
      rect(x, y, width, height, '#101421', 9)
      rect(x, y, width, height, color + '30', 9)
      ctx.strokeStyle = color
      ctx.lineWidth = 1.8
      ctx.stroke()
      label(caption, x + width / 2, y + height / 2, size, white, 'center', true)
    }
    for (let i = -6; i <= 6; i++) {
      line([i * 54 - 97, 154, i * 54 + 97, -154], ink + '16')
      line([-286, i * 26, 286, i * 26], ink + '14')
    }
    if (index === 5) {
      const jobs = [
        { id: 'A', duration: 6, color: ink },
        { id: 'B', duration: 2, color: '#aeafff' },
        { id: 'C', duration: 1, color: '#72e5ce' },
      ]
      label(['ARRIVAL  /  T = 0', 'FIRST IN, FIRST OUT', 'SHORTEST JOB FIRST'][step], 0, -174, 19, ink)
      if (!step) {
        jobs.forEach(({ id, duration, color }, i) => {
          chip(-171, i * 95 - 121, duration * 46, 61, color, id)
          label(duration + ' u', 182, i * 95 - 89, 19, color)
        })
      } else {
        let x = -225
        if (step === 2) jobs.reverse()
        jobs.forEach(({ id, duration, color }) => {
          chip(x, -45, duration * 50 - 5, 90, color, id)
          x += duration * 50
        })
        for (let i = 0; i <= 9; i++) label(String(i), -225 + i * 50, 92, 18, muted)
        const head = -225 + 450 * ((t * 0.16 + 0.28) % 1)
        line([head, -82, head, 62], white, 1.5)
        dot(head, -82, 5, white, true)
      }
    } else if (index === 6) {
      label(['TRANSLATION CACHE', 'A  /  HIT', 'D  /  MISS'][step], 0, -167, 20, ink)
      const slots = ['A', step === 2 ? 'D' : 'B', 'C']
      const focus = step - 1
      slots.forEach((id, i) => {
        const x = -212 + i * 151
        if (i === focus) glow(x + 61, 0, 142, ink + '61')
        chip(x, -54, 122, 108, i === focus ? ink : '#92a3be', id, 46)
        label('0' + i, x + 61, 90, 17, muted)
      })
      if (step) {
        const x = -151 + focus * 151
        line([x, -130, x, -85], ink, 2)
        dot(x, -105 + 17 * sin(t * 3), 5, ink, true)
      }
      label('OLDEST FIRST  /  ' + ['A B C', 'B C A', 'C A D'][step], 0, 163, 18, muted)
    } else {
      label(['FREE SPACE', 'ALLOCATE 24 B', 'COALESCE'][step], 0, -164, 19, ink)
      if (step === 1) {
        chip(-224, -52, 164, 104, '#ff9a69', '24 B used', 23)
        chip(-56, -52, 276, 104, ink, '40 B free', 25)
      } else chip(-224, -52, 444, 104, ink, '64 B free', 32)
      for (let i = 0; i <= 64; i++) {
        const x = -224 + i * 7
        line([x, 70, x, i % 8 ? 77 : 84], muted)
        if (i % 8 === 0) label(String(i), x, 106, 17, muted)
      }
      if (step === 2) {
        const p = 44 + 20 * cos(t * 2)
        for (const side of [-1, 1])
          line([side * p, -97, side * 18, -97, side * 32, -110, side * 18, -97, side * 32, -84], ink, 2)
      }
    }
  }
}

export default function ArchiveArt({ index, step }: { index: number; step: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const accent = accents[index]
    let width = 0,
      height = 0,
      ratio = 1
    let time = 0,
      previous = 0,
      frame = 0
    let targetX = 0,
      targetY = 0,
      x = 0,
      y = 0
    let inViewport = true,
      mounted = true
    let sky: CanvasGradient

    function paint(now: number) {
      if (!ctx || !mounted || !inViewport || !width || !height || document.hidden) return
      const dt = previous ? Math.max(0, Math.min(0.05, (now - previous) / 1000)) : 0
      previous = now
      time += dt
      const reduced = motion.matches
      const intro = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, time / 0.66), 4)
      const light = reduced ? 0 : time
      const speed = 1 - Math.exp(-6 * dt)
      x += (targetX - x) * speed
      y += (targetY - y) * speed
      const dx = reduced ? 0 : x,
        dy = reduced ? 0 : y
      const scale = Math.min(width / 590, height / 574)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, width, height)

      ctx.save()
      ctx.translate(width / 2, height / 2)
      for (let n = 0; n < 126; n++) {
        const depth = (n % 7) / 7
        const px = sin(632 * n) * width * 0.56 + dx * depth * 8
        const py = cos(375 * n) * height * 0.52 + dy * depth * 8 + 4 * cos(1.3 * n + light * 0.4)
        ctx.fillStyle = n % 4 === 0 ? white : accent
        ctx.globalAlpha = 0.08 + 0.17 * depth + 0.05 * cos(1.74 * n + light)
        ctx.fillRect(px, py, 1.2 + depth, 1.2 + depth)
      }
      ctx.globalAlpha = intro
      const zoom = scale * (0.92 + 0.08 * intro)
      ctx.scale(zoom, zoom)
      ctx.translate(dx * 16, dy * 11 + 16 * (1 - intro) + (reduced ? 0 : 3 * cos(light * 0.72)))
      ctx.rotate(dx * 0.015)
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      draw(ctx, index, step, light)
      ctx.restore()
    }

    function loop(now: number) {
      if (!inViewport || document.hidden || motion.matches || !mounted) return
      // Keep these gently moving illustrations at 30 fps on high-refresh screens.
      if (now - previous >= 32) paint(now)
      frame = requestAnimationFrame(loop)
    }
    function resume() {
      cancelAnimationFrame(frame)
      if (!mounted) return
      previous = 0
      paint(performance.now())
      if (!motion.matches) frame = requestAnimationFrame(loop)
    }
    function resize() {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) return
      ratio = Math.min(2, devicePixelRatio, Math.sqrt(2_200_000 / (width * height)))
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      sky = ctx!.createRadialGradient(
        width * 0.47,
        height * 0.42,
        0,
        width * 0.47,
        height * 0.42,
        Math.max(width, height) * 0.73,
      )
      sky.addColorStop(
        0,
        '#' +
          [1, 3, 5]
            .map((i) =>
              Math.floor(9 + parseInt(accent.slice(i, i + 2), 16) * 0.16)
                .toString(16)
                .padStart(2, '0'),
            )
            .join(''),
      )
      sky.addColorStop(0.61, '#0d101b')
      sky.addColorStop(1, '#06070c')
      resume()
    }
    function move(event: PointerEvent) {
      if (motion.matches) return
      const bounds = canvas.getBoundingClientRect()
      targetX = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      targetY = ((event.clientY - bounds.top) / bounds.height) * 2 - 1
    }
    function leave() {
      targetX = targetY = 0
    }

    const size = new ResizeObserver(resize)
    const visibility = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting
      resume()
    })
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', resume)
    motion.addEventListener('change', resume)
    size.observe(canvas)
    visibility.observe(canvas)
    resize()
    document.fonts.ready.then(() => {
      if (mounted && motion.matches) resume()
    })
    return () => {
      mounted = false
      cancelAnimationFrame(frame)
      size.disconnect()
      visibility.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', resume)
      motion.removeEventListener('change', resume)
    }
  }, [index, step])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    />
  )
}
