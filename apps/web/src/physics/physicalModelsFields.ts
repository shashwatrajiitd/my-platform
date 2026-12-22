import * as T from 'three'
import { smooth } from '../math/chaosStage'
import { tau, type Experiment } from './physicalModelsBench'

export const superconductor: Experiment = ({
  root,
  cylinder,
  hoop,
  steel,
  dark,
  neon,
  light,
  wire,
  mist,
  uniforms,
  view,
}) => {
  view.distance = 5.54
  const blue = neon(0x49c6ff),
    amber = neon(0xffb768)
  const magnet = new T.MeshStandardMaterial({ color: 0x943020, metalness: 0.6, roughness: 0.22 })
  cylinder(root, 0.99, -0.86, 0.26, dark)
  cylinder(root, 0.99, -0.6, 0.26, magnet)
  hoop(root, 0.988, -0.73, 0.019, steel)
  hoop(root, 0.968, -0.47, 0.016, amber)
  hoop(root, 0.968, -0.99, 0.016, steel)
  for (let i = 0; i < 4; i++) hoop(root, 0.29 + i * 0.17, -0.47, 0.005, dark)
  const sample = new T.Group()
  root.add(sample)
  cylinder(sample, 0.556, 0, 0.3, dark)
  cylinder(sample, 0.533, 0.15, 0.009, steel)
  hoop(sample, 0.548, 0.143, 0.012, steel)
  hoop(sample, 0.548, -0.143, 0.012, steel)
  const cold = hoop(sample, 0.555, -0.098, 0.012, blue)
  const shine = light(root, 0x51c8ff, 1.25, -0.2)
  const pinned = new T.Group()
  sample.add(pinned)
  for (let i = 0; i < 9; i++) {
    const tube = cylinder(pinned, 0.012, 0, 0.39, amber)
    const a = (i * tau) / 9
    tube.position.set(0.29 * Math.cos(a), 0, 0.29 * Math.sin(a))
    const base = hoop(pinned, 0.035, 0.156, 0.006, amber)
    base.position.x = tube.position.x
    base.position.z = tube.position.z
  }
  const blueFlux = wire(54, 150, 0x51bef9, 0.52),
    pins = wire(9, 150, 0xffbe74, 0.79)
  let y = 0.5,
    cooling = true
  // Cross sections of flux tubes bend outside the body. In a mixed state,
  // a subset of tubes pass through the same local sites in the sample.
  function line(i: number, t: number, p: T.Vector3, through: boolean) {
    const layer = through ? 0 : i % 3
    const a = through ? (i * tau) / 9 : ((i + 0.4) * tau) / 54
    const h = -0.55 - 0.41 * t + (1.92 - layer * 0.37) * Math.sin(Math.PI * t * 1.28)
    const yy =
      t > 0.78 ? -0.87 - 0.19 * Math.sin((Math.PI * (t - 0.78)) / 0.22) - (0.09 * (t - 0.78)) / 0.22 : h
    const u = Math.max(0, (t - 0.325) / 0.675)
    let r = (through ? 0.29 : 0.13 + layer * 0.24) + (1.68 - 0.46 * layer) * Math.sin(Math.PI * u) ** 2
    if (!through && cooling)
      r += Math.max(0, 0.61 + layer * 0.03 - r) * (1 - smooth((Math.abs(yy - y) - 0.17) / 0.28))
    p.set(r * Math.cos(a), yy, r * Math.sin(a))
  }
  const spark = mist(630, `p=position;size=.047;tint=vec3(.38,.79,1.);`)
  const points = spark.geometry.getAttribute('position')
  const point = new T.Vector3()
  return ({ value, choice }, dt) => {
    cooling = value < 1
    const pin = cooling && choice === 1
    const gap = (pin ? 0.8 : 1.02) * Math.sqrt(Math.max(0, 1 - value ** 4))
    y = -0.32 + gap + (cooling && !pin ? 0.022 * Math.sin(uniforms.time.value * 2) : 0)
    sample.position.y = y
    shine.intensity = cooling ? 1.2 : 0
    cold.visible = cooling
    pinned.visible = pins.lines.visible = pin
    blueFlux.path((i, f, p) => line(i, f, p, false))
    if (pin) pins.path((i, f, p) => line(i, f, p, true))
    uniforms.phase.value += dt * 0.18
    for (let k = 0; k < points.count; k++) {
      const through = pin && k >= 540
      line(through ? k % 9 : k % 54, (uniforms.phase.value + k * 0.61803) % 1, point, through)
      points.setXYZ(k, point.x, point.y, point.z)
    }
    points.needsUpdate = true
    return (
      (cooling
        ? pin
          ? 'Mixed state · Trapped flux'
          : 'Meissner state · Flux excluded'
        : 'Normal state · Field penetrates') + ' · Drag to orbit'
    )
  }
}

export const levitation: Experiment = ({
  root,
  cylinder,
  hoop,
  copper,
  steel,
  dark,
  neon,
  light,
  mist,
  uniforms,
  view,
}) => {
  view.distance = 6.93
  view.x = 0.14
  const gold = neon(0xffc086)
  const hardware: T.Mesh[] = []
  for (const sign of [-1, 1]) {
    cylinder(root, 0.66, sign * 1.36, 0.12, steel)
    cylinder(root, 0.51, sign * 1.54, 0.26, dark)
    cylinder(root, 0.61, sign * 1.7, 0.095, steel)
    for (let j = 0; j < 4; j++) hoop(root, 0.517, sign * (1.44 + j * 0.059), 0.017, copper)
    for (let j = 0; j < 7; j++) hoop(root, 0.644 - j * 0.086, sign * 1.3, 0.006, dark)
    hardware.push(hoop(root, 0.66, sign * 1.36, 0.012, gold))
  }
  const a = light(root, 0x319aff, 1.4, 1.11),
    b = light(root, 0xff7d39, 1.2, -1.11)
  const beads = Array.from({ length: 9 }, () => {
    const bead = new T.Mesh(new T.SphereGeometry(0.092, 40, 26), copper)
    root.add(bead)
    return bead
  })
  // Beads are placed at the zeros of cos(kz), slightly perturbed to show
  // restoring motion. Coloured dots follow the pressure envelope.
  const pressure = mist(
    34200,
    `
    float wave=cos(pi*field*q.x);
    float amp=wave*cos(time*2.7);
    float d=.104+abs(wave)*(.38+.08*abs(amp));
    float rho=d*(.42+.58*pow(q.z,.24));
    float a=tau*q.y;
    p=vec3(rho*cos(a),2.6*q.x-1.3,rho*sin(a));
    tint=mix(vec3(1.,.41,.1),vec3(.12,.51,1.),smoothstep(-.12,.12,amp));
    tint*=abs(wave)*(.3+.4*abs(amp));
    size=j<.08?.115:.023;
    if(j<.08)tint*=.087;
 `,
  )
  let fall = 0,
    priorDrive = 0
  return ({ value, choice, paused }, dt) => {
    fall = choice ? (paused && !priorDrive ? 1 : Math.min(1, fall + dt)) : 0
    priorDrive = choice
    pressure.visible = !choice
    for (const ring of hardware) ring.visible = !choice
    a.intensity = b.intensity = choice ? 0 : 1.38
    beads.forEach((bead, i) => {
      bead.visible = i < value
      const y = (2.6 * (i + 0.5)) / value - 1.3
      const angle = i * 2.39996
      const d = Math.min(1, fall * 2) * 0.158 * Math.sqrt(i)
      bead.position.set(
        d * Math.cos(angle),
        Math.max(-1.207, y - 5.2 * fall ** 2 + 0.011 * Math.sin(uniforms.time.value * 4 + 2 * i)),
        d * Math.sin(angle),
      )
    })
    return (
      (choice
        ? 'No drive · Free fall'
        : value + ' pressure node' + (value === 1 ? '' : 's') + ' · Spacing λ/2') + ' · Drag to orbit'
    )
  }
}

export const ferrofluid: Experiment = ({ root, view, uniforms, hoop, dark, steel, cylinder }) => {
  view.x = 0.48
  view.distance = 5.25
  cylinder(root, 1.39, -0.42, 0.16, dark)
  hoop(root, 1.365, -0.348, 0.024, steel)
  hoop(root, 1.362, -0.49, 0.024, steel)
  // Sum three standing modes separated by 120 degrees for a hexagonal
  // lattice, or two orthogonal modes for a square one. The nonlinear
  // sharpening approximates the cusp geometry above onset.
  const liquid = new T.Mesh(
    new T.PlaneGeometry(2.74, 2.74, 288, 288),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
    varying vec3 n,v;
    varying float h;
    varying vec2 xy;
    uniform float time,field,variant;
    float surface(vec2 x){
      float d=length(x);
      vec2 p=x*13.3;
      float hex=(cos(p.y)+2.*cos(.8660254*p.x)*cos(.5*p.y))/3.;
      float square=.5*(cos(p.x)+cos(p.y));
      float u=.5+.5*mix(hex,square,variant);
      float m=exp(-2.9*sqrt(max(.0008,1.0008-u)))-.122;
      float strength=smoothstep(.20,1.,field);
      float breathing=1.+.035*sin(time*2.+4.*d);
      float ripples=.007*cos(17.*d-2.*time)*exp(-d*.92);
      float edge=1.-smoothstep(1.18,1.38,d);
      return edge*(.092+strength*m*(1.25-.43*d*d)*breathing+ripples);
    }
    void main(){
      xy=position.xy;
      h=surface(xy);
      float e=.003;
      float dx=surface(xy+vec2(e,0.))-surface(xy-vec2(e,0.));
      float dz=surface(xy+vec2(0.,e))-surface(xy-vec2(0.,e));
      n=normalMatrix*normalize(vec3(-dx,2.*e,-dz));
      vec4 mv=modelViewMatrix*vec4(xy.x,h-.34,xy.y,1.);
      v=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }
   `,
      fragmentShader: `
     varying vec3 n,v;
     varying float h;
     varying vec2 xy;
     float glint(vec3 R,vec3 light,float power){return pow(max(dot(R,normalize(light)),0.),power);}
     void main(){
       if(length(xy)>1.358)discard;
       vec3 N=normalize(n),V=normalize(v);
       vec3 R=reflect(-V,N);
       float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
       vec3 color=vec3(.029,.035,.045)+vec3(.22,.27,.31)*rim;
       color+=vec3(.84,.95,1.)*glint(R,vec3(.2,.8,-.5),9.);
       color+=vec3(.41,.63,1.)*glint(R,vec3(-.88,.19,.2),20.);
       color+=vec3(1.,.55,.23)*glint(R,vec3(.83,.23,.14),14.);
       color+=vec3(.9,.93,1.)*glint(R,vec3(-.31,.37,.84),42.);
       color+=vec3(.48,.71,1.)*exp(-31.*abs(R.y-.27-R.x*.43));
       color+=vec3(.91,.77,.56)*exp(-43.*abs(R.x-.4*R.z))*smoothstep(-.1,.7,R.y);
       color+=vec3(.1,.165,.21)*h;
       gl_FragColor=vec4(color,1.);
     }
   `,
    }),
  )
  root.add(liquid)
  return ({ value, choice }) =>
    (value < 0.23 ? 'Below onset · Flat surface' : (choice ? 'Square' : 'Hexagonal') + ' instability') +
    ' · Drag to orbit'
}

export const fusion: Experiment = ({
  root,
  hoop,
  cylinder,
  light,
  copper,
  dark,
  steel,
  view,
  mist,
  wire,
  uniforms,
}) => {
  view.x = 0.5
  view.distance = 6.48
  const vessel = new T.Group()
  root.add(vessel)
  cylinder(vessel, 0.31, 0, 1.8, dark)
  for (let i = 0; i < 21; i++) hoop(vessel, 0.311, (i - 10) * 0.082, 0.034, copper)
  for (const sign of [-1, 1]) {
    cylinder(vessel, 0.385, 0.94 * sign, 0.14, steel)
    hoop(vessel, 1.12, 0.71 * sign, 0.046, steel)
    hoop(vessel, 1.12, 0.63 * sign, 0.032, copper)
  }
  const lamp = light(root, 0xff43a8, 4, 0)
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14
    const shape = new T.CatmullRomCurve3(
      Array.from({ length: 60 }, (_, j) => {
        const phi = (tau * j) / 60
        const r = 1.125 + 0.647 * Math.cos(phi + 0.285 * Math.sin(phi))
        return new T.Vector3(r * Math.cos(a), 0.89 * Math.sin(phi), r * Math.sin(a))
      }),
      true,
    )
    vessel.add(new T.Mesh(new T.TubeGeometry(shape, 80, 0.055, 10, true), i % 2 ? copper : steel))
  }
  const plasma = mist(
    71000,
    `
    float a=tau*q.x+time*(1.13+.26*q.z);
    float f=tau*q.y+a*field;
    float d=.398*sqrt(q.z)*(.95+.048*sin(5.*f+2.*time));
    float R=1.125+d*cos(f+.25*sin(f));
    p=vec3(R*cos(a),1.32*d*sin(f),R*sin(a));
    tint=mix(vec3(1.,.62,.18),vec3(.39,.07,.93),smoothstep(.02,.72,q.z));
    size=.028;
    if(j<.11){size=.209;tint*=.027;}
    else tint*=.29;
 `,
  )
  mist(
    5800,
    `
    float a=tau*4.*fract(q.x+time*.034);
    float f=tau*floor(q.y*6.)/6.+a*field;
    float R=1.125+.425*cos(f+.25*sin(f));
    p=vec3(R*cos(a),.561*sin(f),R*sin(a));
    tint=mix(vec3(.28,.88,1.),vec3(1.,.46,.15),variant)*pow(1.-q.x,5.);
    size=.041;tint*=.39+.61*variant;
 `,
  )
  const paths = wire(6, 720, 0x64e4ff, 0.64)
  let previous = 0
  return ({ choice, value }) => {
    vessel.visible = plasma.visible = !choice
    lamp.intensity = choice ? 0 : 3 + Math.sin(4 * uniforms.time.value)
    paths.lines.material.opacity = choice ? 0.78 : 0.16
    if (previous !== value) {
      previous = value
      paths.path((i, f, p) => {
        const a = tau * f * 4,
          theta = (i * tau) / 6 + a * value
        const r = 1.125 + 0.425 * Math.cos(theta + 0.25 * Math.sin(theta))
        p.set(r * Math.cos(a), 0.561 * Math.sin(theta), r * Math.sin(a))
      })
    }
    return value.toFixed(2) + ' poloidal turns per circuit · Drag to orbit'
  }
}
