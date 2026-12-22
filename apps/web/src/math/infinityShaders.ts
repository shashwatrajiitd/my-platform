export const vertex = `#version 300 es
void main(){
 vec2 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`

export const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D orbit;
uniform int count, palette;
uniform vec2 viewport,delta,julia,angles;
uniform float span,depth,time,bulb,flight,isJulia,power,transition;
out vec4 result;

vec3 hue(float f){
 vec3 a=vec3(.075,.012,.26), b=vec3(.086,.28,1.), c=vec3(.16,.94,1.),d=vec3(1.,.52,.105);
 if(palette==1){a=vec3(.048,.007,.094);b=vec3(.74,.065,.16);c=vec3(1.,.46,.016);d=vec3(1.,.96,.68);}
 if(palette==2){a=vec3(.002,.041,.092);b=vec3(.036,.36,.5);c=vec3(.08,.98,.57);d=vec3(.94,.97,.2);}
 if(palette==3){a=vec3(.014,.009,.054);b=vec3(.17,.076,.5);c=vec3(.78,.39,1.);d=vec3(1.,.8,.85);}
 float u=fract(f);
 return mix(mix(mix(mix(a,b,smoothstep(.0,.27,u)),c,smoothstep(.24,.43,u)),d,smoothstep(.43,.58,u)),a,smoothstep(.56,1.,u));
}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.11369,.13787,.10987));
 p3+=dot(p3,p3.yzx+19.19);
 return fract((p3.x+p3.y)*p3.z);
}
vec3 stars(vec2 uv) {
 float f=hash(floor(uv*700.0));
 return vec3(.008,.009,.024)+step(.9995,f)*vec3(.7,.79,1.)*(.49+.35*sin(f*19580.+time*.64));
}
vec2 cmul(vec2 a,vec2 b){
 return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);
}
// Perturb around the CPU orbit Z by tracking d' = (2Z+d)d + dc.
// When cancellation shrinks the full orbit below d, rebase at Z[0]=0.
vec3 quadratic(vec2 uv,vec3 sky) {
 bool j=isJulia>.5;
 vec2 dc=uv*span+delta, base=vec2(0.), d=j?uv*span:vec2(0.);
 vec2 derivative=j?vec2(1.,0.):vec2(0.);
 float derivUnit=1.;
 float r2=0.;
 int k=0;
 int steps=0;
 for(int i=0; i<1024; ++i){
   if(i>=count)break;
   derivative=2.*cmul(d+base,derivative)+vec2(j?0.:derivUnit,0.);
   if(max(abs(derivative.x),abs(derivative.y))>1.e17){
     derivative*=1.e-12;
     derivUnit*=1.e-12;
   }
   if(j){
     d=cmul(d,d)+julia;
   } else {
     d=cmul(2.*base+d,d)+dc;
     k++;
     base=texelFetch(orbit,ivec2(k,0),0).xy;
   }
   vec2 z=base+d;
   r2=dot(z,z);
   steps=i+1;
   if(r2>64.)break;
   if(!j&&(r2<dot(d,d)||dot(base,base)>196.)){
     d=z;k=0;base=vec2(0.);
   }
 }
 if(r2<=64.)return vec3(.003,.002,.014);
 float n=float(steps)+1.-log2(log2(r2)*.5);
 float dist=.5*log(r2)*sqrt(r2)/max(length(derivative),1.e-20)*(derivUnit/span);
 float pixels=dist*min(viewport.x,viewport.y);
 float phase=.201*sqrt(max(.0,n))+.015*n+.024*time;
 float vein=pow(.5+.5*cos(n*2.55),4.);
 float filament=exp(-min(20.,pixels*.88));
 float soft=exp(-min(20.,pixels*.052));
 float far=exp(-min(20.,dist*7.));
 vec3 c=hue(phase)*(.17+.89*far+.22*vein)+mix(hue(phase+.18),vec3(1.,.88,.54),.28)*soft*.4;
 c+=vec3(.68,.87,1.)*filament*.78;
 float mask=mix(smoothstep(1.32,4.96,n)*exp(-dist*3.6),1.,j?0.:smoothstep(.6,6.,depth));
 return mix(sky,c,mask);
}
// Spherical-power Mandelbulb distance estimate with radial derivative.
float de(vec3 p,out float trap){
 vec3 z=p;
 float dr=1.,r=length(z);
 trap=10.;
 for(int i=0;i<17;i++){
   if(i>=count||r>3.9)break;
   trap=min(trap,r);
   float theta=acos(clamp(z.z/max(1.e-7,r),-1.,1.))*power;
   float phi=atan(z.y,z.x)*power;
   float rp=pow(r,power-1.);
   dr=rp*power*dr+1.;
   z=rp*r*vec3(sin(theta)*cos(phi),sin(theta)*sin(phi),cos(theta))+p;
   r=length(z);
 }
 return .5*log(max(r,1.e-7))*r/dr;
}
float df(vec3 p){float q;return de(p,q);}
vec3 normalAt(vec3 p,float eps){
 vec2 d=vec2(1.,-1.)*eps;
 vec3 g=d.xyy*df(p+d.xyy)+d.yyx*df(p+d.yyx)+d.yxy*df(p+d.yxy)+d.xxx*df(p+d.xxx);
 return normalize(g+vec3(1.e-15));
}
vec3 planet(vec2 uv,vec3 sky) {
 float az=angles.x,el=angles.y;
 vec3 dir=vec3(cos(az)*cos(el),sin(az)*cos(el),sin(el));
 vec3 right=vec3(-sin(az),cos(az),0.),up=cross(dir,right);
 float camera=mix(3.36,1.44,flight);
 vec3 eye=dir*camera;
 vec3 ray=normalize(right*uv.x+up*(uv.y+.18*flight)-dir*1.15);
 float b=dot(eye,ray),h=b*b-dot(eye,eye)+1.69;
 vec3 rimColor=hue(.34);
 sky+=rimColor*.24*exp(-5.*abs(h+.04));
 if(h<0.)return sky;
 float total=max(.0,-b-sqrt(h)),limit=-b+sqrt(h);
 float trap=1.,dist=0.,eps=0.;
 bool hit=false;
 vec3 p=eye;
 int steps=0;
 for(int i=0;i<105;i++){
   p=eye+ray*total;
   dist=de(p,trap);
   eps=max(.00009,total*.44/min(viewport.x,viewport.y));
   if(dist<eps){hit=true;break;}
   total+=.83*dist;
   if(total>limit)break;
   steps++;
 }
 if(!hit)return sky+rimColor*.002*float(steps);
 vec3 n=normalAt(p,eps*.95);
 vec3 sun=normalize(1.3*up-1.46*right+.6*dir);
 vec3 fill=normalize(-.15*up+right-.6*dir);
 float edge=pow(1.-clamp(dot(-ray,n),0.,1.),2.7);
 float light=clamp(dot(sun,n),0.,1.);
 float side=max(0.,dot(fill,n));
 float ao=clamp(.54+.52*df(p+.034*n)/.034,0.,1.)*exp(-.021*float(steps));
 float radiance=.047+.32*ao;
 float metal=pow(max(0.,dot(normalize(sun-ray),n)),39.);
 float tint=.12+.42*trap+.035*sin(26.*length(p))+.013*time;
 vec3 base=hue(tint);
 vec3 col=base*(radiance+1.26*light*ao)+rimColor*edge*.58+vec3(1.,.76,.5)*side*ao;
 col+=vec3(1.,.87,.71)*metal*1.8*ao;
 return pow(max(col,vec3(0.)),vec3(.8));
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*viewport)/min(viewport.x,viewport.y);
 vec3 sky=stars(uv);
 vec3 finalColor;
 if(bulb>.999)finalColor=planet(uv,sky);
 else if(bulb<.001)finalColor=quadratic(uv,sky);
 else finalColor=mix(quadratic(uv,sky),planet(uv,sky),smoothstep(0.,1.,bulb));
 float vignette=1.-.54*smoothstep(.45,1.2,length(uv));
 result=vec4(finalColor*vignette*transition,1.);
}`
