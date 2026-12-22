export type Point3 = [number, number, number]
type System = {
  name: string
  // Parameter name, default, bounds and increment.
  params: [string, number, number, number, number][]
  start: Point3
  step: number
  rate: number
  view: Point3
  flow: (x: number, y: number, z: number, p: number[]) => Point3
}

// Each system uses its own integration step and playback rate.
export const systems: System[] = [
  {
    name: 'Lorenz',
    params: [
      ['σ', 10, 7, 16, 0.1],
      ['ρ', 28, 18, 45, 0.1],
      ['β', 8 / 3, 1.8, 4, 0.01],
    ],
    start: [1, 1, 20],
    step: 0.005,
    rate: 1.2,
    view: [-Math.PI / 2, 0, 0],
    flow: (x, y, z, [s, r, b]) => [s * (y - x), x * (r - z) - y, x * y - b * z],
  },
  {
    name: 'Rössler',
    params: [
      ['a', 0.2, 0.13, 0.25, 0.001],
      ['b', 0.2, 0.12, 0.31, 0.001],
      ['c', 5.7, 4.5, 8, 0.01],
    ],
    start: [1, 1, 1],
    step: 0.015,
    rate: 2.6,
    view: [-0.71, 0, 0.05],
    flow: (x, y, z, [a, b, c]) => [-y - z, x + a * y, b + z * (x - c)],
  },
  {
    name: 'Aizawa',
    params: [
      ['a', 0.95, 0.87, 1.02, 0.001],
      ['b', 0.7, 0.61, 0.81, 0.001],
      ['c', 0.6, 0.5, 0.71, 0.001],
    ],
    start: [0.1, 0, 0],
    step: 0.01,
    rate: 1.4,
    view: [-1.27, 0.1, 0],
    flow: (x, y, z, [a, b, c]) => [
      (z - b) * x - 3.5 * y,
      3.5 * x + (z - b) * y,
      c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x * x * x,
    ],
  },
  {
    name: 'Thomas',
    params: [['b', 0.208186, 0.15, 0.23, 0.000001]],
    start: [0.1, 0.2, -0.3],
    step: 0.045,
    rate: 4.6,
    view: [-0.67, 0.77, 0],
    flow: (x, y, z, [b]) => [Math.sin(y) - b * x, Math.sin(z) - b * y, Math.sin(x) - b * z],
  },
  {
    name: 'Halvorsen',
    params: [['a', 1.4, 1.35, 1.59, 0.001]],
    start: [-1.48, -1.51, 2.04],
    step: 0.005,
    rate: 1.2,
    view: [-0.78, 0.63, 0],
    flow: (x, y, z, [a]) => [
      -a * x - 4 * y - 4 * z - y * y,
      -a * y - 4 * z - 4 * x - z * z,
      -a * z - 4 * x - 4 * y - x * x,
    ],
  },
  {
    name: 'Dadras',
    params: [
      ['a', 3, 2.8, 3.2, 0.01],
      ['b', 2.7, 2.55, 2.85, 0.01],
      ['c', 1.7, 1.55, 1.85, 0.01],
    ],
    start: [1, 1, 1],
    step: 0.005,
    rate: 1.4,
    view: [-0.47, 0.15, 0],
    flow: (x, y, z, [a, b, c]) => [y - a * x + b * y * z, c * y - x * z + z, 2 * x * y - 9 * z],
  },
]

export function rk4(s: System, p: number[], q: Point3): Point3 {
  const [x, y, z] = q,
    h = s.step
  const a = s.flow(x, y, z, p)
  const b = s.flow(x + (h * a[0]) / 2, y + (h * a[1]) / 2, z + (h * a[2]) / 2, p)
  const c = s.flow(x + (h * b[0]) / 2, y + (h * b[1]) / 2, z + (h * b[2]) / 2, p)
  const d = s.flow(x + h * c[0], y + h * c[1], z + h * c[2], p)
  return [
    x + (h * (a[0] + 2 * b[0] + 2 * c[0] + d[0])) / 6,
    y + (h * (a[1] + 2 * b[1] + 2 * c[1] + d[1])) / 6,
    z + (h * (a[2] + 2 * b[2] + 2 * c[2] + d[2])) / 6,
  ]
}

export const orbitKernel = `
@group(0) @binding(0) var<storage, read> src:array<vec4f>;
@group(0) @binding(1) var<storage, read_write> dst:array<vec4f>;
@group(0) @binding(2) var<uniform> cfg:array<vec4f,2>;
fn flow(q:vec3f)->vec3f{
  let x=q.x;let y=q.y;let z=q.z;
  let a=cfg[0].x;let b=cfg[0].y;let c=cfg[0].z;
  switch (i32(cfg[1].x)){
    case 0:{return vec3f(a*(y-x),x*(b-z)-y,x*y-c*z);}
    case 1:{return vec3f(-y-z,x+a*y,b+z*(x-c));}
    case 2:{return vec3f((z-b)*x-3.5*y,3.5*x+(z-b)*y,c+a*z-z*z*z/3.0-(x*x+y*y)*(1.0+0.25*z)+0.1*z*x*x*x);}
    case 3:{return sin(q.yzx)-a*q;}
    case 4:{return -a*q-4.0*(q.yzx+q.zxy)-q.yzx*q.yzx;}
    default:{return vec3f(y-a*x+b*y*z,c*y-x*z+z,2.0*x*y-9.0*z);}
  }
}
@compute @workgroup_size(64)
fn advance(@builtin(global_invocation_id) gid:vec3u){
  let id=gid.x;
  var q=src[id].xyz;
  let h=cfg[0].w;
  for(var i=0;i<i32(cfg[1].y);i++){
    let a=flow(q);
    let b=flow(q+a*h*0.5);
    let c=flow(q+b*h*0.5);
    let d=flow(q+c*h);
    q+=h*(a+2.0*(b+c)+d)/6.0;
  }
  dst[id]=vec4f(q,1.0);
}
`
