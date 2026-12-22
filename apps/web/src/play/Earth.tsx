import ChartLab from './ChartLab'
import * as T from 'three'
import { useEffect, useRef, useState } from 'react'
import { studio, drag, mesh, tau } from './studio'
import { clamp } from './hooks'

const places: [string, string, number, number][] = [
  ['New Delhi', 'IIT Delhi · Mathematics and Computing', 28.61, 77.21],
  ['Germany', 'Max Planck Institute · ML research', 51.16, 10.45],
  ['Bangalore', 'Samsung R&D · Engineering', 12.97, 77.59],
  ['Mumbai', 'Purplle · Applied AI', 19.08, 72.88],
  ['San Francisco', 'Turgon AI · Remote from India', 37.775, -122.42],
]
function vector(lat: number, lon: number) {
  return new T.Vector3().setFromSphericalCoords(1, ((90 - lat) * tau) / 360, ((90 + lon) * tau) / 360)
}
export default function Earth() {
  const [charts, show] = useState(false)
  return (
    <>
      <div className="data-switch pg-groups">
        <button aria-pressed={!charts} onClick={() => show(false)}>
          Globe
        </button>
        <button aria-pressed={charts} onClick={() => show(true)}>
          Charts
        </button>
      </div>
      {charts ? <ChartLab /> : <Globe />}
    </>
  )
}
function Globe() {
  const ref = useRef<HTMLCanvasElement>(null),
    [city, visit] = useState(0)
  const selection = useRef(0)
  useEffect(() => {
    const canvas = ref.current!,
      s = studio(canvas, 'earth', false)
    if (!s) return
    const world = new T.Group()
    s.scene.add(world)
    const loader = new T.TextureLoader()
    const textures = ['daymap', 'nightmap', 'clouds'].map((name) => loader.load('/play/' + name + '.jpg'))
    const material = new T.ShaderMaterial({
      uniforms: {
        day: { value: textures[0] },
        night: { value: textures[1] },
        clouds: { value: textures[2] },
      },
      vertexShader: `varying vec3 n; varying vec2 st;
    void main(){n=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n; varying vec2 st;
    uniform sampler2D day,night,clouds;
    void main(){
      vec3 sun=normalize(vec3(-.92,.43,.38));
      vec3 N=normalize(n);
      float d=dot(N,sun);
      vec3 albedo=texture2D(day,st).rgb;
      float cover=texture2D(clouds,st).r;
      vec3 light=mix(albedo,vec3(.95,.97,1.),cover*.78);
      vec3 sea=vec3(.48,.43,.36)*smoothstep(.06,.23,albedo.b-albedo.r)*pow(max(0.,dot(N,normalize(sun+vec3(0,0,1)))),48.);
      vec3 dark=texture2D(night,st).rgb*vec3(1.1,1.,.82)+vec3(.01,.012,.025);
      vec3 color=mix(dark,light*(.32+1.06*sqrt(max(d,0.)))+sea,smoothstep(-.165,.15,d));
      float rim=pow(1.-max(N.z,0.),3.);
      gl_FragColor=vec4(color+vec3(.29,.63,1.)*rim*(.72+.47*d),1.);
    }`,
    })
    mesh(world, new T.SphereGeometry(1, 128, 96), material)
    const stars = new Float32Array(9000)
    for (let i = 0; i < stars.length; i += 3)
      new T.Vector3().randomDirection().multiplyScalar(28).toArray(stars, i)
    s.scene.add(
      new T.Points(
        new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(stars, 3)),
        new T.PointsMaterial({ size: 0.037, color: 0xa5bdff, opacity: 0.52, transparent: true }),
      ),
    )
    const coral = new T.MeshBasicMaterial({ color: 0xff571d, toneMapped: false })
    const destinations = places.map(([, , lat, lon]) => vector(lat, lon))
    const pins = destinations.map((p) =>
      mesh(world, new T.SphereGeometry(0.011, 20, 14), coral, ...p.clone().multiplyScalar(1.012).toArray()),
    )
    const routes = destinations.slice(1).map((p) => {
      const from = destinations[0]
      const curve = Array.from({ length: 110 }, (_, i) =>
        from
          .clone()
          .lerp(p, i / 109)
          .normalize()
          .multiplyScalar(1.009 + from.distanceTo(p) * 0.22 * Math.sin((i / 109) * Math.PI)),
      )
      return mesh(
        world,
        new T.TubeGeometry(new T.CatmullRomCurve3(curve), 110, 0.0025, 6, false),
        new T.MeshBasicMaterial({ color: 0xffaa55, transparent: true }),
      )
    })
    let lat = 0.31,
      lon = -1.07,
      previous = -1
    drag(canvas, (dx, dy) => {
      lat = clamp(lat + dy * 3, -1.55, 1.55)
      lon += dx * 5
    })
    const stop = s.loop((dt, t, aspect) => {
      const i = selection.current
      if (i !== previous) {
        previous = i
        lat = (places[i][2] * tau) / 360
        lon = (-places[i][3] * tau) / 360
        routes.forEach((m, k) => {
          ;(m.material as T.MeshBasicMaterial).opacity = i === 0 || k + 1 === i ? 1 : 0.18
        })
      }
      world.rotation.order = 'XYZ'
      const k = 1 - Math.exp(-5 * dt)
      const d = lon - world.rotation.y
      world.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * k
      world.rotation.x += (lat - world.rotation.x) * k
      pins.forEach((p, k) => p.scale.setScalar(k === i ? 1.8 + 0.4 * Math.sin(t * 5) : 1))
      s.camera.position.z = 3.97 / Math.min(1, aspect)
    })
    return () => {
      stop()
      textures.forEach((t) => t.dispose())
    }
  }, [])
  return (
    <>
      <div className="pg-stage planet">
        <canvas className="pg-canvas" ref={ref} />
        <div className="pg-stat">
          <b>{places[city][0]}</b>
          <br />
          {places[city][1]}
        </div>
        <div className="pg-credit">
          <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </div>
      </div>
      <div className="pg-controls">
        {places.map(([name], i) => (
          <button
            aria-pressed={i === city}
            key={name}
            onClick={() => {
              selection.current = i
              visit(i)
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </>
  )
}
