// Deterministic angular texture — the same stellar field in both chapters.
export const skyGLSL = `
float random(vec2 q){
  vec3 p=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float valueNoise(vec2 p) {
  vec2 f=fract(p),i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(random(i),random(i+vec2(1,0)),f.x),
             mix(random(i+vec2(0,1)),random(i+1.),f.x),f.y);
}
float cloud(vec2 p){
  float h=0.,s=.56;
  for(int j=0;j<5;j++){
    h+=s*valueNoise(p);
    p=mat2(1.69,-1.13,1.13,1.69)*p+vec2(12.2,35.6);
    s*=.51;
  }
  return h;
}
vec3 pinpoints(vec2 coord,float size,float chance,float gain) {
  vec2 cell=coord*size,base=floor(cell);
  float seed=random(base);
  if(seed<1.-chance)return vec3(0.);
  vec2 f=fract(cell)-.21-.58*vec2(random(base+.65),random(base+13.99));
  float power=pow((1.-seed)/chance,6.);
  float r=dot(f,f);
  vec3 tint=mix(vec3(.31,.59,1.),vec3(1.,.78,.59),random(base+9.31));
  float core=exp(-r*(360.-210.*power));
  float halo=exp(-r*21.)*.067;
  return gain*(core+halo)*tint*(.06+1.7*power);
}
vec3 sky(vec3 direction){
  vec3 d=normalize(direction);
  // Use three local planar charts to avoid a sharp longitude seam.
  vec2 p=vec2(dot(d,vec3(.8,.47,.3)),dot(d,vec3(-.18,-.19,.965)));
  vec2 q=vec2(dot(d,vec3(.4,-.83,.4)),p.y+.1*d.x);
  float m=cloud(8.*q);
  float h=q.y+.13*m-.02;
  float band=exp(-abs(h)*6.);
  float lanes=cloud(q*vec2(23.,42.)+vec2(m,.8*m));
  float mist=max(.0,m*.61+lanes*.55-.32);
  vec3 galaxy=mix(vec3(.044,.104,.24),vec3(.28,.15,.088),smoothstep(.25,.75,m));
  vec3 base=vec3(.0014,.0021,.0054)+galaxy*(.08+2.*band)*mist*mist;
  base+=mix(vec3(.31,.41,.86),vec3(.9,.72,.52),m)*band*pow(mist,2.)*random(floor(q*2300.))*.13;
  base+=pinpoints(q,56.,.22,.56)+pinpoints(p+q*.63,139.,.38,.46);
  base+=pinpoints(q*1.15+p*.6,322.,.84,.18);
  return base;
}
vec3 filmic(vec3 rgb,float exposure){
  vec3 x=max(rgb*exposure,vec3(.0));
  vec3 h=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
  return pow(clamp(h,0.,1.),vec3(.4545));
}
`
