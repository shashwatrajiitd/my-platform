import * as T from 'three'
import { tau, type Experiment } from './physicalModelsBench'

// Kinematic sketch in the frame travelling with a leapfrogging pair.
// The forward ring expands while the trailing one contracts and passes
// through its core. Circulation controls both roll and exchange speed.
export const vortex: Experiment = ({ view, mist, uniforms }) => {
  view.x = 0.365
  view.distance = 5.55
  mist(
    97600,
    `
    float signRing=step(.5,q.x)*2.-1.;
    float t=phase*.73;
    float a=tau*q.y+.074*sin(5.*t+tau*q.y*6.);
    float rho=pow(fract(2.*q.x),1.8);
    float sheet=floor(q.z*9.)/9.;
    float b=tau*sheet+phase*2.4/(.48+rho)+.27*sin(7.*a+8.*sheet+phase)
       +.48*(j-.5)+.14*cos(12.*a+2.*t);
    float d=(.032+.263*rho)*(.88+.165*sin(6.*a+2.*t)+.21*r);
    float R=.91+signRing*.355*sin(t)+d*cos(b)+.014*sin(8.*a+2.*t);
    float z=signRing*.50*cos(t)+d*sin(b)+.027*sin(5.*a+t);
    p=vec3(R*cos(a),z,R*sin(a));
    tint=mix(vec3(.058,.47,.98),vec3(1.,.28,.068),step(0.,signRing));
    tint=mix(tint,vec3(1.),.13*pow(1.-rho,2.));
    size=.016+.019*j;
    if(r>.92){size=.173;tint*=.052;}
    else tint*=.24+.33*rho;
    tint*=.54+.46*sqrt(field);
  `,
  )
  return ({ value }, dt) => {
    uniforms.phase.value += dt * value
    return 'Leapfrogging rings · Γ = ' + value.toFixed(1) + ' · Drag to orbit'
  }
}

export const radiation: Experiment = ({ root, view, neon, wire, mist, uniforms }) => {
  view.x = 0.12
  view.y = -0.21
  view.auto = 0
  view.distance = 6.44
  // Particle rest position stays fixed on screen. If a source point is
  // distance d behind the charge, its wavelet has radius d / (n beta).
  const x = 1.08
  const charge = new T.Mesh(new T.SphereGeometry(0.056, 32, 20), neon(0xfff6d8))
  charge.position.x = x
  root.add(charge)
  const axis = wire(1, 1, 0x92d7ff, 0.68)
  axis.path((_, f, p) => p.set(-2.5 + 5 * f, 0, 0))
  mist(
    580,
    `
    p=vec3(1.08,0.,0.);
    tint=vec3(.28,.62,1.);
    if(j<.9){size=1.;tint*=.0028;}
    else{size=.35;tint*=.15;}
  `,
  )
  const front = wire(10, 140, 0x64aaff, 0.34)
  const normal = wire(2, 1, 0xffcb87, 0.82)
  const shroud = mist(
    44700,
    `
    float k=1./(field*mix(1.33,1.51,variant));
    float d=pow(q.z,.61)*2.16;
    float angle=tau*q.x;
    float axial=sqrt(max(0.,1.-k*k));
    float y=d*k*(1.+.04*(q.y-.5));
    p=vec3(1.08-d*axial,y*cos(angle),y*sin(angle));
    float band=pow(fract(7.*q.z-time*1.22),6.);
    tint=vec3(.055,.47,1.)*(.43+band*.8)*(1.-smoothstep(.69,1.,q.z));
    if(j<.06){size=.20;tint*=.089;}
  `,
  )
  mist(
    13500,
    `
    float k=1./(field*mix(1.33,1.51,variant));
    float d=2.35*fract((floor(q.x*10.)+phase)*.1);
    float a=tau*q.y;
    float b=2.*q.z-1.;
    float c=sqrt(1.-b*b);
    p=vec3(1.08-d+k*d*b,k*d*c*cos(a),k*d*c*sin(a));
    size=.026;
    tint=vec3(.09,.47,1.)*.58*(1.-d*.42);
  `,
  )
  return ({ value, choice }, dt) => {
    const n = choice ? 1.51 : 1.33,
      k = 1 / (n * value),
      on = k < 1
    uniforms.phase.value = (uniforms.phase.value + dt * value * 2.1) % 1
    shroud.visible = normal.lines.visible = on
    front.path((i, f, p) => {
      const d = (i + uniforms.phase.value) * 0.235
      p.set(x - d + k * d * Math.cos(tau * f), k * d * Math.sin(tau * f), 0)
    })
    if (on)
      normal.path((i, f, p) => {
        const d = 1.64
        p.set(x - d + f * d * k * k, (i ? 1 : -1) * f * d * k * Math.sqrt(1 - k * k), 0)
      })
    return (
      (on
        ? 'Emission angle θ = ' + ((Math.acos(k) * 360) / tau).toFixed(1) + '°'
        : 'Below threshold · No emission') +
      ' · β threshold ' +
      (1 / n).toFixed(3)
    )
  }
}

export const bridge: Experiment = ({ view, camera, root, mist, wire, uniforms }) => {
  view.x = 0.0
  view.auto = 0
  view.distance = 10
  const stars = mist(
    14600,
    `
    float a=tau*q.x;
    float b=q.y*2.-1.;
    float c=sqrt(1.-b*b);
    p=vec3(c*cos(a),c*sin(a),b)*(25.+r*24.);
    tint=mix(vec3(.48,.7,1.),vec3(1.,.53,.27),q.z)*(.37+j);
    size=.127+.295*pow(r,6.);
  `,
  )
  // The meridian is an isometric embedding of the equatorial slice.
  // Its arclength coordinate ell satisfies dr² + dz² = d ell².
  mist(
    74600,
    `
    float u=q.x*2.-1.;
    float l=sign(u)*pow(abs(u),1.65)*3.24;
    float radius=sqrt(field*field+l*l);
    float z=field*asinh(l/field);
    float a=tau*q.y+.095*time+1.41*z;
    float rr=radius*(1.+.046*(r+j+q.z-1.5));
    p=vec3(rr*cos(a),rr*sin(a),z);
    tint=mix(vec3(1.,.29,.1),vec3(.11,.46,1.),smoothstep(-.54,.55,l));
    tint*=.28*(1.-smoothstep(1.9,3.24,abs(l)));
    tint*=.75+.24*cos(7.*a+11.*z+time);
    size=.026+.017*q.z;
    if(j<.12){size=.22;tint*=.057;}
  `,
  )
  const spokes = wire(46, 128, 0x7b9bff, 0.28)
  const hoops = wire(53, 120, 0x6bceff, 0.47)
  mist(
    2100,
    `
    float l=6.*fract(q.y-time*.082)-3.;
    float R=sqrt(field*field+l*l);
    float z=field*asinh(l/field);
    float a=tau*floor(q.x*46.)/46.;
    p=vec3(R*cos(a),R*sin(a),z);
    tint=mix(vec3(1.,.44,.22),vec3(.28,.75,1.),smoothstep(-.43,.43,l));
    tint*=1.2*(1.-smoothstep(1.7,3.,abs(l)));
    size=.046;
  `,
  )
  let prior = 0
  return ({ choice, value }, _, fit) => {
    if (value !== prior) {
      const dot = (l: number, a: number, p: T.Vector3) => {
        const r = Math.hypot(value, l)
        p.set(r * Math.cos(a), r * Math.sin(a), value * Math.asinh(l / value))
      }
      spokes.path((i, f, p) => dot((f - 0.5) * 5.8, (tau * i) / 46, p))
      hoops.path((i, f, p) => {
        const u = i / 26 - 1
        dot(Math.sign(u) * Math.abs(u) ** 1.48 * 2.9, tau * f, p)
      })
      prior = value
    }
    const t = uniforms.time.value
    if (choice) {
      root.rotateX(1.22)
      root.rotateZ(t * 0.074)
      camera.position.z = 10.6 * fit
    } else {
      // Alternate approach directions so both mouths remain explorable.
      const orbit = 0.236 * t - 1.15
      const extent = 2.6 + 1.4 * value + value * Math.asinh(3 / value)
      const angle = orbit + Math.PI / 2
      const skew = Math.sin(orbit)
      camera.position.set(
        (0.22 + 0.1 * Math.sin(angle * 2)) * value,
        0.12 * value,
        extent * Math.cos(angle) * Math.min(1.35, fit),
      )
      camera.rotation.y = Math.PI * 0.5 * (1 - Math.tanh(5 * Math.cos(orbit)))
      root.rotateZ(t * 0.082)
      stars.rotation.y = 0.038 * t + skew * 0.07
    }
    return (choice ? 'Exterior · Equatorial slice' : 'Through the throat') + ' · Hypothetical bridge'
  }
}
