export const gridVertex = `
uniform vec4 holes;
uniform vec2 strength;
uniform sampler2D train;
uniform float progress,polar;
varying vec2 coord;
varying vec3 world;
varying float wave;
void main(){
 vec2 p=position.xy;
 float radius=length(p);
 float theta=atan(p.y,p.x);
 vec4 h=texture2D(train,vec2(clamp((progress-.125*radius+.5)/1.5,.001,.999),.5));
 float intensity=mix(h.r,h.g,polar);
 float lobes=cos(2.*theta-1.570796*polar);
 wave=intensity*lobes*min(1.,radius*2.)/(.75+.35*radius);
 float a=length(p-holes.xy),b=length(p-holes.zw);
 float wells=strength.x/(1.+18.*a*a)+strength.y/(1.+18.*b*b);
 coord=p;
 world=vec3(p+.042*wave*vec2(cos(theta),sin(theta)),wave*.31-wells-.15);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
}`

export const gridFragment = `
varying vec2 coord;
varying vec3 world;
varying float wave;
uniform float burst;
float net(vec2 uv,float width){
 vec2 line=abs(fract(uv-.5)-.5)/max(fwidth(uv),vec2(.0001));
 return 1.-smoothstep(0.,width,min(line.x,line.y));
}
void main(){
 float radius=length(coord);
 float edge=1.-smoothstep(1.9,4.3,radius);
 vec3 N=normalize(cross(dFdx(world),dFdy(world)));
 float slope=1.-abs(N.z);
 float l=net(coord*8.,1.2);
 float thick=net(coord*2.,1.4);
 float ripple=abs(wave);
 vec3 c=vec3(.08,.43,.84)*(.09+.5*l+.35*thick)*(.6+1.4*slope+ripple);
 c+=vec3(.1,.41,.89)*(.18*slope+.73*ripple);
 c+=mix(vec3(.075,.22,.85),vec3(.34,1.,1.),step(0.,wave))*(.42+l)*ripple;
 c+=vec3(.45,.75,1.)*l*pow(slope,4.);
 c+=vec3(.99,.46,.08)*exp(-radius*radius*3.)*burst;
 gl_FragColor=vec4(c*edge,1.);
}`

export const blackHole = `
uniform float time,shake,phase;
varying vec2 p;
float glow(float d,float width){return exp(-abs(d)/width);}
void main(){
 vec2 q=p;
 float r=length(q);
 float a=atan(q.y,q.x);
 float edge=.385+shake*.028*cos(2.*a+phase);
 float d=r-edge;
 float bright=.17+.83*pow(.5+.5*cos(a-phase),2.);
 float f=sin(13.*a+40.*r+time*3.)*.6+sin(8.*a-77.*r-time*4.)*.4;
 float photon=glow(d-.008,.0075);
 float halo=glow(d-.018,.087);
 float arc=glow(d-.045-.011*f,.028);
 vec3 c=vec3(1.,.73,.34)*photon*2.7;
 c+=vec3(1.,.36,.049)*(.64*halo+arc*.59)*(.47+bright);
 c+=vec3(.93,.59,.31)*glow(d-.015,.023)*bright;
 c+=vec3(.78,.18,.043)*glow(d,.27)*(.28+bright*.35);
 c+=vec3(.18,.4,1.)*.7*glow(d+.014,.009);
 c*=smoothstep(-.023,-.003,d);
 float alpha=(1.-smoothstep(.405,.69,r));
 c*=1.-smoothstep(.72,.99,r);
 gl_FragColor=vec4(c,alpha);
}`

export const starsVertex = `
attribute vec3 tint;
attribute float diameter;
varying vec3 pigment;
void main(){
 pigment=tint;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_PointSize=diameter;
}`
export const starsFragment = `
varying vec3 pigment;
void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(pigment*(exp(-d*d*57.)+.12*exp(-d*d*14.)),1.);
}
`
