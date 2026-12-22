import { skyGLSL } from './stellarSky'

export const blackHoleFragment = `
precision highp float;
uniform vec2 resolution;
uniform float time, spin, radius, latitude, inner, edge, glow, curvature, angle,zoom, opening, lens;
${skyGLSL}
const float TAU=6.28318530718;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}

vec3 disk(float r,vec2 pos,float delay,float xi,float eyeFactor, out float alpha){
  // Thin, circular, prograde flow. Ω and uᵗ are in geometric units.
  float r32=r*sqrt(r);
  float omega=1./(r32+spin);
  float g=eyeFactor*sqrt(max(.001,1.-3./r+2.*spin/r32))/(1.+spin/r32)/(1.-omega*xi);
  float temp=pow(inner/r,.75)*pow(max(.0001,1.-sqrt(inner/r)),.25);
  vec2 p=turn(-omega*(time*.95-delay*.05)*12.-angle)*normalize(pos);
  float stream=cloud(p*vec2(2.5,2.1)+vec2(r*.53,-r*.81));
  float lanes=cloud(3.6*p+vec2(r*2.3,r*3.8)+stream*.42);
  float detail=valueNoise(vec2(10.*r+p.x,p.y*7.6+4.*lanes));
  float filament=pow(.5+.5*sin(64.*r+stream*45.+p.x*4.),5.);
  float wave=.18+1.2*stream+.65*lanes+.35*detail+.43*filament;
  float streak=wave*wave;
  float broadband=pow(clamp(g,.15,2.),3.4);
  float innerFade=smoothstep(inner*.96,inner*1.1,r);
  float outerFade=1.-smoothstep(8.,17.6,r);
  alpha=clamp((.37+.29*streak)*innerFade*outerFade*glow,0.,.985);
  vec3 ember=vec3(1.,.138,.016),warm=vec3(1.,.54,.17),hot=vec3(1.,.95,.89);
  vec3 tint=mix(ember,warm,smoothstep(.21,.68,temp*g));
  tint=mix(tint,hot,smoothstep(.51,.9,temp*g));
  return tint*(.018+pow(temp*1.97,4.2)*streak*1.27)*broadband;
}

vec3 lattice(float r,vec2 p){
  float ring=abs(fract(r*.5)-.5);
  float meridian=abs(fract(atan(p.y,p.x)/TAU*32.)-.5);
  float thread=1.-smoothstep(.016,.066,min(ring,meridian));
  return vec3(.08,.6,1.)*thread*(1.-smoothstep(13.,30.,r));
}

vec4 accel(vec4 u,vec4 coeff){
  // xyz is the radial unit vector in a frame that absorbs frame dragging.
  // This removes the azimuth singularity of θ near either pole.
  vec3 q=u.xyz;
  vec3 a=-(coeff.x+2.*coeff.y*q.z*q.z)*q;
  a.z+=coeff.y*q.z;
  float x=u.w;
  return vec4(a,x*((coeff.y-coeff.x)+x*(coeff.z-x*coeff.w)));
}

vec3 trace(vec2 uv){
  float a=spin,a2=a*a;
  float cs=cos(latitude),sn=sin(latitude),r=radius;
  vec3 origin=vec3(cs,0.,sn);
  vec3 right=vec3(0.,1.,0.),up=vec3(-sn,0.,cs);
  vec3 view=normalize(vec3(uv*zoom,1.));
  // Inside the photon sphere the inward sky disappears. Turn the
  // hovering camera outward so the remaining escape cone is visible.
  float tilt=(1.-smoothstep(2.05,5.6,r))*2.54;
  view.yz=turn(-tilt)*view.yz;
  vec3 straight=normalize(-view.z*origin+view.x*right+view.y*up);
  if(lens<.001)return sky(straight);
  float S=r*r+a2*sn*sn,D=r*r-2.*r+a2;
  float A=(r*r+a2)*(r*r+a2)-a2*D*cs*cs;
  float lapse=sqrt(S*D/A);
  float omega=2.*a*r/A;
  float L=-view.x*sqrt(A/S)*cs;
  float energy=lapse+omega*L;
  float xi=L/energy;
  float pt=view.y*sqrt(S)/energy;
  float eta=pt*pt+sn*sn*(xi*xi/(cs*cs)-a2);
  float norm2=xi*xi+eta;
  float invK=inversesqrt(norm2+1.+a2);
  float obs=1./energy;
  vec4 coeff=vec4(norm2,a2,3.*((xi-a)*(xi-a)+eta),2.*a2*eta)*(invK*invK);
  vec4 u=vec4(origin,1./r);
  float du=view.z*sqrt(D*S)/(energy*r*r);
  vec4 v=vec4(up*pt-right*xi/cs,du)*invK;
  float drag=0.,delay=0.,closeness=0.,tau=1.;
  vec3 col=vec3(0.);
  vec4 force=accel(u,coeff);
  float lastZ=u.z;
  int crossings=0;
  bool escaped=false;
  // Integrate the separated null equations in rescaled Mino time.
  for(int i=0;i<106;i++){
    float x=u.w;
    float h=.089;
    vec4 prev=u;
    u+=h*(v+.5*h*force);
    vec4 next=accel(u,coeff);
    v+=.5*h*(force+next);
    force=next;
    float um=.5*(x+u.w);
    float J=1.-2.*um+a2*um*um;
    drag-=h*invK*a*(2.*um-a*xi*um*um)/max(J,.005);
    delay+=h*invK/max(.001,um*um);

    if(u.z*lastZ<.0&&crossings<4){
      float f=lastZ/(lastZ-u.z);
      float crossing=mix(prev.w,u.w,f);
      float rad=1./max(.0001,crossing);
      if(rad>edge&&rad<31.){
        vec2 pos=turn(drag)*mix(prev.xy,u.xy,f);
        if(rad>=inner&&rad<24.&&glow>.0001){
          float alpha;
          vec3 emit=disk(rad,pos,delay,xi,obs,alpha);
          col+=tau*alpha*emit;
          tau*=1.-alpha;
        }
        if(curvature>.0)col+=tau*curvature*lattice(rad,pos);
      }
      crossings++;
    }
    lastZ=u.z;
    if(u.w<=0.){u=mix(prev,u,prev.w/(prev.w-u.w));escaped=true;break;}
    if(u.w>=1./edge||tau<.015)break;
    // A diffuse, artist-directed halo above and below the emitting sheet.
    float z=abs(u.z);
    float rDisk=1./u.w;
    float f=smoothstep(inner*.66,inner*1.04,rDisk)*(1.-smoothstep(10.,28.,rDisk));
    closeness+=tau*f*exp(-19.*z)*(.64+.36*cos(rDisk*.4))*h;
  }
  vec3 background=vec3(0.);
  if(escaped){
    vec3 farDir=normalize(u.xyz);
    farDir.xy=turn(drag)*farDir.xy;
    background=sky(farDir);
  }
  col+=glow*closeness*vec3(.23,.046,.008);
  col+=tau*background*(1.-.72*glow);
  if(lens>.999)return col;return mix(sky(straight),col,lens);
}

void main(){
 vec2 uv=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
 vec3 c=trace(turn(angle*.18)*uv);
 // All radiances remain linear HDR until the final filmic tone map.
 c*=1.-.44*smoothstep(.36,1.36,length(uv));
 gl_FragColor=vec4(filmic(c,opening*mix(.15,1.,smoothstep(2.5,7.,radius))),1.);
}`
