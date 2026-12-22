import { useEffect, useRef } from 'react'
import * as T from 'three'
import { frames } from '@/play/hooks'

// Orthographic view of the limb. Texture coordinates follow a rotating sphere,
// keeping the terminator fixed relative to the sun as the clouds drift.
const sky = `
uniform sampler2D land, cities, clouds;
uniform vec2 res, eye;
uniform float epoch;
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
 a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 f=fract(p); f=f*f*(3.-2.*f); p=floor(p);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
}
float dust(vec2 p){
 float d=0.; for(int i=0;i<6;i++){d+=abs(noise(p)-.5)*exp2(-float(i)*.7);p=mat2(1.6,1.45,-1.45,1.6)*p;}return d;
}
vec3 stars(vec2 p,float s,float f){
 p*=s;vec2 c=floor(p); float v=hash(c);
 vec2 a=fract(p)-vec2(hash(c+31.),hash(c+7.));
 float r=length(a)*1000./s;float h=pow(v,f);
 return mix(vec3(.44,.66,1.),vec3(1.,.84,.67),hash(c+1.))*(exp(-r*r/(.19+h))+.045*exp(-.63*r))*h;
}
void main(){
 vec2 st=gl_FragCoord.xy/res;
 float aspect=res.x/res.y;
 vec2 p=st*vec2(aspect,1.);
 bool mobile=aspect<.89;
 vec2 center=mobile?vec2(.94*aspect,-.49):vec2(1.0*aspect+.28,-.55);
 float R=mobile?.94:1.32;
 vec2 dir=normalize(mobile?vec2(-aspect*.28,1.):vec2(-.46*aspect,1.21));
 center+=eye*.034;
 vec2 sun=center+dir*(R+.007);
 vec2 delta=p-sun;
 float ds=length(delta);
 vec2 q=(p-center)/R;
 float edge=length(q)-1.;
 vec2 b=p+eye*.009+vec2(epoch*.0008,0.);
 float fil=dust(b*4.);
 float strip=exp(-6.*abs(b.y-.44*b.x-.12+fil*.28));
 vec3 color=vec3(.009,.014,.033)+vec3(.24,.36,.55)*strip*fil*fil;
 color+=.46*stars(b,176.,14.)+.7*stars(b*.99,72.,11.)+1.45*stars(b,26.,12.);
 color+=vec3(.23,.39,.68)*exp(-10.*abs(edge))*(.23+exp(-ds));
 if(edge<0.){
   vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));
   vec3 L=normalize(vec3(dir,-1.07));
   float lit=dot(n,L);
   vec3 u=normalize(vec3(.35,.71,.56));
   vec3 v=normalize(cross(u,vec3(0.,1.,0.)));
   vec3 h=vec3(dot(n,v),dot(n,u),dot(n,cross(v,u)));
   vec2 uv=vec2(.66+atan(h.z,h.x)/6.283185+epoch*.002+eye.x*.029,.5+asin(h.y)/3.14159);
   vec2 cuv=uv+vec2(.07+epoch*.00018,.0);
   float air=texture2D(clouds,cuv).r;
   float shadow=texture2D(clouds,cuv+.0014).r;
   float slope=texture2D(clouds,cuv+.00015).r-texture2D(clouds,cuv-.00015).r;
   vec3 surface=texture2D(land,uv).rgb*vec3(.56,.78,1.);
   float light=smoothstep(-.065,.47,lit);
   surface=mix(surface*(1.-.7*shadow),vec3(.87,.92,1.)*(.57+.48*air-.37*shadow+slope*1.5),clamp(air*1.7,0.,1.));
   vec3 night=texture2D(cities,uv).rgb;
   color=surface*(vec3(.055,.078,.148)+light*mix(vec3(1.36,.61,.28),vec3(.73,.91,1.22),light));
   color+=night*vec3(1.65,1.32,.97)*(1.-light)*(1.-.55*air);
   color+=vec3(.09,.39,.87)*pow(1.-n.z,3.)*(.22+light);
   color+=vec3(.56,.36,.16)*pow(max(dot(normalize(L+vec3(0.,0.,1.)),n),0.),60.)*(1.-air);
 }
 color+=vec3(.37,.69,1.)*(exp(-abs(edge)*310.)+.3*exp(-abs(edge)*90.));
 vec3 flame=mix(vec3(1.,.36,.075),vec3(1.,.9,.56),exp(-ds*14.));
 float aura=.23*exp(-ds*3.)+.85*exp(-ds*14.)+1.6*exp(-ds*60.)+4.*exp(-ds*ds*15000.);
 color+=flame*(aura+.26*exp(-abs(delta.y)*280.-abs(delta.x)*3.));
 color+=vec3(1.,.53,.23)*exp(-abs(edge)*44.)*.75*exp(-ds*5.);
 color=min(color,vec3(.62))+.38*(1.-exp(-max(vec3(0.),color-.62)/.38));
 color+=.017*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(color,1.);
}`
export default function Orbit({ paused }: { paused: boolean }) {
  const view = useRef<HTMLCanvasElement>(null),
    frozen = useRef(paused)
  frozen.current = paused
  useEffect(() => {
    const canvas = view.current!,
      gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
    if (!gl) return
    const renderer = new T.WebGLRenderer({ canvas, context: gl })
    let loaded = 0,
      dirty = true,
      prev = 0
    const maps = ['daymap', 'nightmap', 'clouds'].map((name) => {
      const map = new T.TextureLoader().load('/play/' + name + '.jpg', () => {
        loaded++
        dirty = true
      })
      map.wrapS = T.RepeatWrapping
      map.anisotropy = 4
      return { value: map }
    })
    const target = new T.Vector2(),
      eye = new T.Vector2(),
      res = new T.Vector2()
    const uniforms = {
      epoch: { value: 0 },
      res: { value: res },
      eye: { value: eye },
      land: maps[0],
      cities: maps[1],
      clouds: maps[2],
    }
    const quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: sky,
        uniforms,
        depthTest: false,
      }),
    )
    const camera = new T.Camera()
    const move = (e: PointerEvent) => target.set(e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight)
    canvas.addEventListener('pointermove', move)
    const size = new ResizeObserver(() => {
      dirty = true
    })
    size.observe(canvas)
    const stop = frames((t) => {
      if (loaded < 3 || (!dirty && (frozen.current || t - prev < 1 / 32))) return
      if (dirty) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight
        if (!w || !h) return
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2200000 / (w * h))))
        renderer.setSize(w, h, false)
        renderer.getDrawingBufferSize(res)
        dirty = false
      }
      if (!frozen.current) {
        uniforms.epoch.value += Math.min(0.08, t - prev)
        eye.lerp(target, 0.07)
      }
      prev = t
      renderer.render(quad, camera)
      canvas.style.opacity = '1'
    })
    return () => {
      stop()
      size.disconnect()
      canvas.removeEventListener('pointermove', move)
      quad.geometry.dispose()
      quad.material.dispose()
      maps.forEach((m) => m.value.dispose())
      renderer.dispose()
    }
  }, [])
  return <canvas ref={view} className="ph-vista" aria-hidden="true" />
}
