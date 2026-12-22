import * as T from 'three'
import { add, glow, mesh, randomSequence, tau } from './fieldScene'

// Procedural surface noise shared by the auroral curtains and corona.
const noise = `
 float hash(vec3 p){
   vec3 v=fract(p*vec3(.1031,.103,.0973));
   v+=dot(v,v.yzx+33.33);
   return fract((v.x+v.y)*v.z);
 }
 float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1.,0.,0.)),f.x),
    mix(hash(i+vec3(0.,1.,0.)),hash(i+vec3(1.,1.,0.)),f.x),f.y),
    mix(mix(hash(i+vec3(0.,0.,1.)),hash(i+vec3(1.,0.,1.)),f.x),
    mix(hash(i+vec3(0.,1.,1.)),hash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);
 }
`
const sphereVertex = `
 varying vec3 unit;
 varying vec3 view;
 varying vec2 st;
 varying vec3 sight;
 void main(){
  unit=normal;st=uv;view=normalMatrix*normal;
  vec4 v=modelViewMatrix*vec4(position,1.);
  sight=-v.xyz;gl_Position=projectionMatrix*v;
 }`
export function planet(root: T.Object3D, r: number, refresh: () => void) {
  const loader = new T.TextureLoader()
  const day = loader.load('/play/daymap.jpg', refresh),
    night = loader.load('/play/nightmap.jpg', refresh),
    clouds = loader.load('/play/clouds.jpg', refresh)
  const sphere = mesh(
    root,
    new T.SphereGeometry(r, 112, 72),
    new T.ShaderMaterial({
      uniforms: { day: { value: day }, night: { value: night }, clouds: { value: clouds } },
      vertexShader: sphereVertex,
      fragmentShader: `
    varying vec2 st;
    varying vec3 view,sight;
    uniform sampler2D day,night,clouds;
    void main(){
      vec3 n=normalize(view),eye=normalize(sight);
      float face=max(0.,dot(n,eye)),sun=dot(n,normalize(vec3(-.9,.25,-.66)));
      vec3 land=texture2D(day,st).rgb;
      vec3 light=mix(land,vec3(.86,.92,1.),texture2D(clouds,st).r*.74);
      vec3 dark=texture2D(night,st).rgb*vec3(1.35,1.06,.7)+light*vec3(.035,.077,.18);
      vec3 surface=mix(dark,light*(.27+sqrt(max(0.,sun))),smoothstep(-.24,.18,sun));
      vec3 rim=vec3(.12,.46,1.)*(.72+.53*sun)*pow(1.-face,4.);
      gl_FragColor=vec4(surface+rim,1.);
    }`,
    }),
  )
  const atmosphere = mesh(
    root,
    new T.SphereGeometry(r * 1.105, 84, 52),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      vertexShader: sphereVertex,
      fragmentShader: `varying vec3 view,sight;
  void main(){float a=abs(dot(normalize(view),normalize(sight)));
    gl_FragColor=vec4(.16,.53,1.,.54*pow(a*2.4,5.));}`,
    }),
  )
  glow(root, 0x1247a5, r * 3.5).material.opacity = 0.24
  return {
    sphere,
    atmosphere,
    stop() {
      day.dispose()
      night.dispose()
      clouds.dispose()
    },
  }
}

export function curtains(root: T.Object3D, radius: number) {
  // Vertical sheets sample multiple layers of changing density. Each sheet
  // follows a wrinkled polar oval just above Earth's limb.
  const time = { value: 0 },
    wind = { value: 1 }
  for (let j = 0; j < 5; j++) {
    const field = mesh(
      root,
      new T.PlaneGeometry(1, 1, 540, 42),
      new T.ShaderMaterial({
        uniforms: { time, wind, band: { value: j }, radius: { value: radius } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        vertexShader: `
    varying vec2 st; varying vec3 local;
    uniform float time,wind,band,radius;
    void main(){
      st=uv;float a=uv.x*6.283185;

      float at=a+time*.055+band*.04;
      float latitude=.33+band*.064+.067*sin(at*6.+cos(at*4.)*2.)+.042*sin(at*13.-time*.2)+.015*cos(32.*at);
      float theta=latitude+.13*uv.y+.06*wind;
      float altitude=radius+.021+uv.y*(.38+.27*wind)*(.83+.14*sin(13.*at));
      vec3 p=vec3(cos(a)*sin(theta),cos(theta),sin(a)*sin(theta));
      local=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p*altitude,1.);
    }`,
        fragmentShader:
          noise +
          `
    varying vec2 st;varying vec3 local;uniform float time,wind,band;
    void main(){
      vec2 q=normalize(local.xz);
      float y=st.y;
      float ray=noise(vec3(q*77.,.44*time+.73*y+band));
      float current=noise(vec3(q*9.,.24*time+band*.65));
      float thread=noise(vec3(q*207.,.34*time));
      float a=(.078+ray*ray*.97+thread*.19)*(.03+current*current*1.7);
      float feather=exp(-4.5*y)*smoothstep(0.,.046,y);
      vec3 emission=mix(vec3(.2,1.,.41),vec3(.01,.86,.89),smoothstep(.1,.4,y));
      emission=mix(emission,vec3(.94,.18,1.),smoothstep(.35,.68,y));
      gl_FragColor=vec4(emission,(.22+.66*wind)*feather*a);
    }`,
      }),
    )
    field.frustumCulled = false
  }
  return { time, wind }
}
export function star(root: T.Object3D, r: number) {
  const clock = { value: 0 },
    flare = { value: 0 }
  const ball = mesh(
    root,
    new T.SphereGeometry(r, 144, 88),
    new T.ShaderMaterial({
      uniforms: { clock, flare },
      vertexShader: sphereVertex,
      fragmentShader:
        noise +
        `
    varying vec3 unit,view,sight;
    uniform float clock,flare;
    void main(){
     vec3 n=normalize(unit);
     vec3 p=n*4.+clock*.007;
     float a=noise(p*2.+clock*.03);
     float b=noise(p*4.75+a);
     float c=noise(p*12.+b+clock*.1);
     float d=noise(p*36.+c);
     float granules=noise(p*89.+d);
     float cell=noise(p*123.+granules);
     float heat=.24*a+.19*b+.17*c+.15*d+.1*granules+.15*cell;
     float rim=1.-max(.0,dot(normalize(view),normalize(sight)));
     float strength=smoothstep(.19,.85,heat);
     vec3 color=mix(vec3(.21,.012,.003),vec3(1.,.24,.009),strength);
     color+=vec3(1.,.84,.28)*pow(strength,4.)*(1.+flare);
     color*=1.-.45*rim*rim;
     color+=vec3(1.,.22,.014)*pow(rim,9.);
     gl_FragColor=vec4(color,1.);
    }`,
    }),
  )
  const corona = mesh(
    root,
    new T.SphereGeometry(r * 1.13, 110, 58),
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: sphereVertex,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.BackSide,
      fragmentShader:
        noise +
        `
   varying vec3 unit,view,sight;
   uniform float clock;
   void main(){
    float k=abs(dot(normalize(view),normalize(sight)));
    float noise0=noise(normalize(unit)*67.+clock*.4);
    gl_FragColor=vec4(1.,.19,.003,pow(k*2.12,7.)*(.25+noise0*.76));
   }`,
    }),
  )
  const halo = glow(root, 0xff4c06, r * 3.8)
  halo.material.opacity = 0.63
  return { ball, corona, clock, flare }
}

export function windParticles(root: T.Object3D) {
  const g = new T.BufferGeometry(),
    data = new Float32Array(27000 * 3),
    dice = randomSequence(38161)
  for (let i = 0; i < data.length; i += 3) {
    data[i] = dice()
    data[i + 1] = dice() * tau
    data[i + 2] = dice()
  }
  g.setAttribute('position', new T.BufferAttribute(data, 3))
  const time = { value: 0 },
    wind = { value: 1 }
  const points = add(
    root,
    new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms: { time, wind },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
  uniform float time,wind;
  varying float bright;
  void main(){
   float x=fract(position.x+time*(.037+.052*wind))*13.-6.5;
   float k=position.z;
   float a=position.y;
   float offset=mix(k*3.2,2.+k*.98,smoothstep(-4.,-.6,x))*mix(1.,.85,smoothstep(0.,6.,x));
   vec3 p=vec3(x,offset*cos(a),offset*sin(a));
   bright=wind*.29*pow(1.-k,2.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=1.55;
  }`,
        fragmentShader: `varying float bright;void main(){gl_FragColor=vec4(.36,.83,1.,bright);}`,
      }),
    ),
  )
  points.frustumCulled = false
  return { time, wind }
}
