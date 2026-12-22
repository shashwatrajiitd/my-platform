import * as T from 'three'
import { skyGLSL } from './stellarSky'

// Inverse aberration samples the extended sky. The separate forward pass
// projects actual point sources to preserve the smallest features.
export function flightSky() {
  const uniforms = {
    aspect: { value: 1 },
    beta: { value: 0 },
    colorShift: { value: 1 },
    beaming: { value: 1 },
    time: { value: 0 },
    zoom: { value: 1 },
  }
  const direction = `
 uniform float aspect,beta,colorShift,beaming,time,zoom;
 vec3 aim(vec3 p) {
   float a=.074*sin(.2*time)+.19,b=.04*cos(.14*time);
   p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
   p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;
   return p;
 }
 vec3 spectral(vec3 rgb,float f){
    float amount=clamp(log2(max(f,.001))*.56,-1.,1.)*colorShift;
    vec3 tint=amount>0.?vec3(.2,.54,1.5):vec3(1.8,.46,.14);
    return mix(rgb,dot(rgb,vec3(.23,.61,.16))*tint,abs(amount));
 }
 `
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec2 p;
   void main(){p=position.xy;gl_Position=vec4(p,1.,1.);}`,
      fragmentShader: `
    ${direction}
    ${skyGLSL}
    varying vec2 p;
    void main(){
      vec3 view=normalize(vec3(1.,p.x*aspect*zoom,p.y*zoom));
      float gamma=1./sqrt((1.-beta)*(1.+beta));
      float D=1./(gamma*(1.-beta*view.x));
      vec3 n=vec3((view.x-beta)/(1.-beta*view.x),view.yz*D);
      vec3 d=aim(normalize(n));
      vec3 field=sky(d);
      vec3 star=normalize(vec3(.79,-.45,.22));
      float r=length(d-star);
      float diffuse=.54*exp(-r*15.)+.047*exp(-r*3.);
      vec3 sun=vec3(1.,.58,.33)*(diffuse+min(38.,.0003/(r*r+.000001)));
      sun+=vec3(1.,.75,.56)*exp(-abs(d.z-star.z)*470.)*exp(-r*11.);
      float gain=mix(1.,clamp(pow(D,4.),.012,9.),beaming);
      vec3 light=spectral(field+sun,D)*gain;
      light*=1.-.33*smoothstep(.46,1.24,length(p));
      gl_FragColor=vec4(filmic(light,.76),1.);
    }`,
    }),
  )
  bg.frustumCulled = false
  bg.renderOrder = -10
  const n = 16500,
    xyz = new Float32Array(n * 3),
    seed = new Float32Array(n)
  let random = 16743
  function rand() {
    random = (random * 16807) % 2147483647
    return random / 2147483647
  }
  for (let i = 0; i < n; i++) {
    const y = 2 * rand() - 1,
      phi = rand() * Math.PI * 2,
      r = Math.sqrt(1 - y * y)
    xyz[3 * i] = r * Math.cos(phi)
    xyz[3 * i + 1] = r * Math.sin(phi)
    xyz[3 * i + 2] = y
    seed[i] = rand()
  }
  const stars = new T.Points(
    new T.BufferGeometry()
      .setAttribute('position', new T.BufferAttribute(xyz, 3))
      .setAttribute('seed', new T.BufferAttribute(seed, 1)),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
       ${direction}
       attribute float seed;
       varying vec3 light;
       varying float size;
       void main(){
         // Rotate the star catalogue into camera axes, then boost along +x.
         float a=.074*sin(.2*time)+.19,b=.04*cos(.14*time);
         vec3 v=position;
         v.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*v.yz;
         v.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*v.xy;
         float gamma=1./sqrt((1.-beta)*(1.+beta));
         float f=gamma*(1.+beta*v.x);
         float mu=(v.x+beta)/(1.+beta*v.x);
         if(mu<.001){gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;return;}
         vec2 xy=v.yz/(zoom*mu*f*vec2(aspect,1.));
         gl_Position=vec4(xy,.998,1.);
         float luminosity=.041+.44*pow(seed,7.)+1.16*pow(seed,58.);
         vec3 intrinsic=mix(vec3(1.,.6,.36),vec3(.64,.84,1.),fract(seed*31.));
         float gain=mix(1.,clamp(pow(f,4.),.018,6.),beaming);
         light=spectral(intrinsic,f)*luminosity*gain;
         size=1.3+seed+pow(seed,48.)*9.;
         gl_PointSize=size;
       }`,
      fragmentShader: `
       varying vec3 light;
       varying float size;
       void main(){
         float d=length(gl_PointCoord-.5);
         float strength=exp(-d*d*mix(12.,58.,smoothstep(2.,8.,size)))+.12*exp(-12.*d*d);
         gl_FragColor=vec4(light,strength);
       }`,
    }),
  )
  stars.frustumCulled = false
  stars.renderOrder = -5
  return { stars, bg, uniforms }
}
