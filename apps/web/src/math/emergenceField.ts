export const width = 384,
  height = 192
export const presets: [string, number, number][] = [
  ['Spots', 0.03, 0.062],
  ['Stripes', 0.062, 0.0609],
  ['Labyrinths', 0.029, 0.057],
  ['Branching', 0.0545, 0.062],
  ['Self-replicating spots', 0.0367, 0.0649],
  ['Waves', 0.014, 0.045],
]
export function seedField(single: boolean, preset: number) {
  const field = new Float32Array(width * height * 2)
  for (let i = 0; i < field.length; i += 2) field[i] = 1
  let seed = 1278
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const count = single ? 1 : [195, 154, 87, 32, 94, 15][preset]
  for (let n = 0; n < count; n++) {
    const cx = n === 0 ? width / 2 : random() * width,
      cy = n === 0 ? height / 2 : random() * height
    const radius = single ? 6 : 3 + 4 * random()
    for (let y = Math.floor(cy - radius); y < cy + radius; y++)
      for (let x = Math.floor(cx - radius); x < cx + radius; x++) {
        if (x < 0 || x >= width || y < 0 || y >= height || Math.hypot(x - cx, y - cy) > radius) continue
        const i = 2 * (y * width + x)
        field[i] = 0.13 + 0.2 * random()
        field[i + 1] = 0.75 + 0.25 * random()
      }
  }
  return field
}

// Use a periodic parameterization, joining opposite longitudes over sphere
// poles. Adjust longitudinal sample spacing as parallels shorten. This is a
// metric-aware finite difference approximation on a regular UV lattice.
export const growthKernel = `
@group(0) @binding(0) var<storage, read> src:array<vec2f>;
@group(0) @binding(1) var<storage, read_write> dst:array<vec2f>;
@group(0) @binding(2) var<uniform> cfg:array<vec4f,3>;
const w=${width};const h=${height};
fn cell(i:i32, j:i32) -> vec2f {
  var x=i; var y=j;
  if(cfg[1].x==1.0 && (j<0||j>=h)){
    x+=w/2;
    y=select(0,h-1,j>=h);
  }
  return src[u32(((y+h)%h)*w+(x+w)%w)];
}
@compute @workgroup_size(8,8)
fn advance(@builtin(global_invocation_id) id:vec3u){
 let x=i32(id.x);let y=i32(id.y);
 let here=cell(x,y);
 let t=(f32(y)+.5)/f32(h);
 var metric=1.0;
 if(cfg[1].x==1.0){metric=max(.04,sin(3.14159265*t));}
 if(cfg[1].x==2.0){metric=1.15+.5*cos(6.2831853*(t-.5));}
 let skip=max(1,i32(round(1.0/metric)));
 let a=cell(x+skip,y)+cell(x-skip,y)+cell(x,y+1)+cell(x,y-1);
 let b=cell(x+skip,y+1)+cell(x-skip,y+1)+cell(x+skip,y-1)+cell(x-skip,y-1);
 let lap=.2*a+.05*b-here;
 let f=cfg[0].x;let k=cfg[0].y;
 let r=here.x*here.y*here.y;
 let rhs=lap*cfg[0].zw+vec2f(f*(1.0-here.x)-r,r-(f+k)*here.y);
 var next=clamp(here+cfg[1].y*rhs,vec2f(0),vec2f(1));
 if(cfg[2].x>=0.0){
  let dims=vec2f(f32(w),f32(h));
  let dp=abs(vec2f(id.xy)+vec2f(.5)-cfg[2].xy*dims);
  let d=length(min(dp,dims-dp)*vec2f(metric,1.0));
  if(d<cfg[2].z){next=vec2f(.18,.85);}
 }
 dst[id.y*${width}u+id.x]=next;
}`

export const growthGLSL = `
uniform sampler2D prev;
uniform vec4 rates;
uniform vec4 setup;
uniform vec3 brush;
const int w=${width},h=${height};
vec2 cell(int x, int y){
 if(setup.x==1.&& (y<0||y>=h)){
  x+=w/2;y=clamp(y,0,h-1);
 }
 return texelFetch(prev,ivec2((x+w)%w,(y+h)%h),0).xy;
}
void main(){
 int x=int(gl_FragCoord.x),y=int(gl_FragCoord.y);
 vec2 c=cell(x,y);
 float t=gl_FragCoord.y/float(h);
 float metric=1.;
 if(setup.x==1.)metric=max(.04,sin(3.14159265*t));
 if(setup.x==2.)metric=1.15+.5*cos(6.2831853*(t-.5));
 int s=max(1,int(floor(1./metric+.5)));
 vec2 a=cell(x+s,y)+cell(x-s,y)+cell(x,y+1)+cell(x,y-1);
 vec2 b=cell(x+s,y+1)+cell(x-s,y+1)+cell(x+s,y-1)+cell(x-s,y-1);
 vec2 lap=.2*a+.05*b-c;
 float f=rates.x,k=rates.y,r=c.x*c.y*c.y;
 vec2 rhs=lap*rates.zw+vec2(f*(1.-c.x)-r,r-(f+k)*c.y);
 vec2 next=clamp(c+setup.y*rhs,0.,1.);
 if(brush.x>=0.){
  vec2 dims=vec2(float(w),float(h));
  vec2 dp=abs(gl_FragCoord.xy-brush.xy*dims);
  float d=length(min(dp,dims-dp)*vec2(metric,1.));
  if(d<brush.z)next=vec2(.18,.85);
 }
 gl_FragColor=vec4(next,0.,1.);
}
`
