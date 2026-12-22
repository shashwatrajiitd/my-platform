import * as T from 'three'
import { tau } from './dimensionsGeometry'

// The vertex shader lifts each sample to a circle in S³ and projects it to
// R³ from the north pole. Adjacent samples form a screen-facing ribbon.
// Fill and halo share the same instanced geometry, including in the close-ups.
export function buildFibers() {
  const samples = 156,
    limit = 360
  const strip = new T.InstancedBufferGeometry()
  const coords: number[] = [],
    indices: number[] = [],
    base: number[] = []
  for (let i = 0; i <= samples; i++) {
    coords.push((i / samples) * tau, -1, 0, (i / samples) * tau, 1, 0)
    const k = i * 2
    if (i < samples) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  // Interleaving families keeps the first few fibers distinct while the
  // photographer opens up the full torus.
  for (let i = 0; i < limit; i++) {
    const band = i % 9
    base.push(band, Math.floor(i / 9), i)
  }
  strip.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  strip.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(base), 3))
  strip.setIndex(indices)
  const root = new T.Group()
  const values = {
    clock: { value: 0 },
    intensity: { value: 0.9 },
    latitude: { value: 0.4 },
    resolution: { value: new T.Vector2(1, 1) },
  }
  for (const halo of [false, true]) {
    const material = new T.ShaderMaterial({
      uniforms: { ...values, halo: { value: halo ? 1 : 0 } },
      transparent: true,
      side: T.DoubleSide,
      depthTest: true,
      depthWrite: !halo,
      blending: halo ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `
       attribute vec3 seed;
       uniform vec2 resolution;
       uniform float latitude,clock,halo;
       varying vec4 ink;
       varying float across,spark;
       const float TAU=6.28318530718;
       vec4 orbit(float t,float eta,float phi) {
         float a=cos(eta),b=sin(eta);
         float w=b*sin(t+phi);
         vec3 p=vec3(a*cos(t),a*sin(t),b*cos(t+phi))/(1.-w);
         return projectionMatrix*modelViewMatrix*vec4(p,1.);
       }
       vec3 spectrum(float x){
         vec3 hue=.5+.5*cos(TAU*(x+vec3(.04,.695,.38)));
         return pow(hue,vec3(1.3))*.98+.07;
       }
       void main(){
         float phase=seed.x*TAU/9.+clock*.057;
         float layer=fract(seed.y*.618034);
         float eta=.11+.87*layer+.055*cos(phase+clock*.36);
         float phi=phase+layer*(1.85*latitude+.22)+.06*cos(clock*.41+phase);
         float t=position.x;
         vec4 p=orbit(t,eta,phi);
         vec4 next=orbit(t+.003,eta,phi);
         vec2 tangent=normalize((next.xy/next.w-p.xy/p.w)*resolution);
         float scale=clamp(6./p.w,.55,2.1);
         float width=(halo>.5?8.5:1.65)*max(.72,min(resolution.x,resolution.y)/740.)*scale;
         p.xy+=vec2(tangent.y,-tangent.x)*position.y*2.*width/resolution*p.w;
         gl_Position=p;
         across=position.y;
         float angle=seed.x/9.+.17*layer+.013*clock;
         vec3 tint=spectrum(angle+.085*sin(t+phase));
         float speed=(.61+.19*sin(phase))*clock;
         spark=pow(max(0.,cos(t+seed.y*.022+phase-speed)),104.);
         float light=.82+.43*cos(t-1.8*phase+clock*.12);
         ink=vec4(tint,light*scale);
       }`,
      fragmentShader: `
       varying vec4 ink;
       varying float across,spark;
       uniform float halo,intensity;
       void main(){
         float s=abs(across);
         if(halo>.5){
            float a=exp(-4.3*s*s)*(.065+.1*spark)*intensity;
            gl_FragColor=vec4(ink.rgb,ink.a*a);
         }else{
            if(s>.91)discard;
            float gleam=pow(max(0.,1.-abs(across+.13)),4.);
            vec3 color=ink.rgb*(.46+.55*ink.a)+vec3(.54*gleam+.48*spark)*ink.a;
            float alpha=(1.-smoothstep(.42,.99,s))*(.22+.78*intensity);
            gl_FragColor=vec4(color,alpha);
         }
       }`,
    })
    material.forceSinglePass = true
    const thread = new T.Mesh(strip, material)
    thread.frustumCulled = false
    thread.renderOrder = halo ? 2 : 1
    root.add(thread)
  }
  return { root, strip, values }
}
