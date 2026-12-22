// Shade the concentration field in the same parameterization used to
// displace the vertices. Reconstruct a tangent frame for fine surface detail.
export const surfaceVertex = `
uniform sampler2D field;
uniform float relief,wrap;
uniform int surface;
varying vec2 st;
varying vec3 incident,n,tanU,tanV;
const float pi=3.14159265;
void main(){
  st=uv;
  vec3 axis=normal;
  vec3 p=position;
  float a=(uv.x-.5)*2.*pi;

  vec3 tangent=vec3(1.,0.,0.);
  if(surface==1){
    p=mix(vec3((uv.x-.5)*4.,(uv.y-.5)*2.,0.),p,wrap);
    axis=normalize(mix(vec3(0.,0.,1.),axis,wrap));
    tangent=normalize(mix(tangent,vec3(cos(a),0.,-sin(a)),wrap));
  }
  else if(surface==2)tangent=vec3(-sin(a),cos(a),0.);
  float v=texture2D(field,st).g;
  if(surface==1)v*=smoothstep(0.,.023,min(st.y,1.-st.y));
  p+=axis*relief*(smoothstep(.025,.375,v)-.38);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  incident=-mv.xyz;
  n=normalMatrix*axis;
  tanU=normalMatrix*tangent;
  tanV=normalMatrix*cross(axis,tangent);
  gl_Position=projectionMatrix*mv;
}`

export const surfaceFragment = `
uniform sampler2D field;
uniform vec2 pixel;
uniform float relief,appear;
uniform int surface;
varying vec2 st;
varying vec3 incident,n,tanU,tanV;
vec2 lookup(vec2 p){
 if(surface==1 && (p.y<0.||p.y>1.)){
  p.x+=.5;p.y=1.-abs(1.-abs(p.y));
 }
 vec2 c=texture2D(field,fract(p)).xy;
 if(surface==1)c=mix(vec2(1.,0.),c,smoothstep(0.,.023,min(p.y,1.-p.y)));
 return c;
}
float heightAt(vec2 p){return smoothstep(.015,.37,lookup(p).y);}
void main(){
  vec2 c=lookup(st);
  float u=c.r, v=c.g;
  float dx=heightAt(st+vec2(pixel.x,0.))-heightAt(st-vec2(pixel.x,0.));
  float dy=heightAt(st+vec2(0.,pixel.y))-heightAt(st-vec2(0.,pixel.y));
  vec3 N=normalize(n-(dx*tanU+dy*tanV)*relief*25.);
  if(!gl_FrontFacing)N=-N;
  vec3 V=normalize(incident);
  vec3 L=normalize(vec3(-.55,.78,.6));
  vec3 H=normalize(V+L);
  vec3 R=reflect(-V,N);
  float rim=pow(1.-max(dot(N,V),0.),3.);
  float key=max(dot(N,L),0.);
  float lobe=max(dot(N,H),0.);
  float gold=smoothstep(.196,.265,v);
  float ridge=exp(-abs(v-.235)*83.);
  float core=smoothstep(.023,.24,v);
  vec3 albedo=mix(vec3(.009,.031,.033),vec3(.014,.29,.23),core);
  albedo=mix(albedo,vec3(.91,.49,.139),gold);
  vec3 radiance=albedo*(.24+.78*key);
  radiance+=vec3(.03,.20,.15)*pow(max(0.,1.-u),1.45)*(1.-gold);
  radiance+=vec3(.98,.8,.4)*(.26*ridge+pow(lobe,73.)*.75);
  radiance+=vec3(.41,.92,.81)*pow(lobe,12.)*.26;
  radiance+=vec3(.36,1.,.75)*rim*(.32+key*.52);
  radiance+=vec3(.23,.91,.89)*pow(max(dot(R,normalize(vec3(.53,-.27,.3))),0.),31.)*.45;
  radiance+=vec3(.04,.12,.08)*smoothstep(.04,.11,v)*(1.-gold);
  // Rectangular studio reflections and a warm grazing highlight.
  vec3 softbox=normalize(vec3(-.22,.44,.72));
  float across=abs(dot(R,normalize(cross(softbox,vec3(.0,.0,1.)))));
  float strip=pow(max(dot(R,softbox),.0),8.)*exp(-8.*across);
  radiance+=vec3(1.,.88,.65)*strip*(.34+.68*gold);
  radiance+=vec3(1.,.49,.12)*pow(max(0.,dot(R,normalize(vec3(.85,.65,-.35)))),24.)*.7;
  radiance=1.15*radiance/(.86+.37*radiance);
  if(surface==0)radiance*=.4+.6*smoothstep(0.,.12,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
  gl_FragColor=vec4(radiance*appear,1.);
}`
