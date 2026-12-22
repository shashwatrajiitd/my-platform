import * as T from 'three'

export function sky() {
  const uniforms = {
    time: { value: 0 },
    nebula: { value: 0 },
    ratio: { value: 1 },
    early: { value: 0 },
    plasma: { value: 0 },
    cmb: { value: 0 },
    stars: { value: 1 },
    fog: { value: 1 },
  }
  const shade = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
 `,
    fragmentShader: `
 varying vec2 st;
 uniform float ratio,time,nebula,early,plasma,cmb,stars,fog;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
   vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);
   return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float fbm(vec2 p){
   float a=.5, n=0.;
   for(int j=0;j<5;j++){
     n+=a*noise(p);p=mat2(1.73,1.15,-1.15,1.73)*p+17.;a*=.54;
   }
   return n;
 }
 void main(){
  vec2 p=(st-.5)*vec2(ratio,1.);
  float r=length(p);
  float cloud=fbm(p*3.1+time*.002);
  vec2 cell=p*162.;
  float star=smoothstep(.989,1.,hash(floor(cell)))*exp(-75.*dot(fract(cell)-.5,fract(cell)-.5));
  vec3 c=vec3(.005,.008,.022)+stars*star*vec3(.66,.74,1.);
  c+=vec3(.075,.038,.134)*fog*cloud*cloud;
  if(nebula>.005){
   // Integrate a small stack of gas-density slices along each view ray.
   vec3 ray=normalize(vec3(p,-1.4));
   float glow=0.;
   for(int j=0;j<6;j++){
    float z=float(j)*.21;
    vec3 q=ray*(.87+z);
    float eddies=noise(q.xy*7.+q.z*.47+cloud*1.83);
    float density=noise(q.xy*16.+eddies*1.1+time*.007);
    glow+=pow(max(0.,density*eddies),2.);
   }
   c+=nebula*glow*vec3(.20,.081,.48)*exp(-2.*r*r);
  }
  if(early+plasma>0.){
    vec2 q=p*5./(1.1+.8*early+time*.08);
    float curl=fbm(q+vec2(time*.053,.3));
    float turbulent=fbm(q*2.8+vec2(3.*curl,time*.07));
    float front=abs(sin(turbulent*16.+curl*4.+time*.13));
    vec3 plasmaColor=vec3(1.,.41,.09)*turbulent+vec3(.79,.19,.06)*pow(front,9.);
    vec3 origin=vec3(1.,.52,.12)*exp(-3.*r)*1.4+vec3(.9,.5,.2)*exp(-27.*r);
    c+=plasmaColor*(plasma+early*.44)+origin*early;
  }
  if(cmb>0.){
   vec2 ellipse=p*vec2(1.,2.)/(min(.47*ratio,.78));
   float mask=1.-smoothstep(.99,1.,length(ellipse));
   vec2 sphere=vec2(ellipse.x/sqrt(max(.035,1.-ellipse.y*ellipse.y)),ellipse.y);
   float temp=fbm(sphere*37.)*.63+fbm(sphere*73.+3.)*.37;
   vec3 cold=mix(vec3(.09,.12,.5),vec3(.24,.72,.95),smoothstep(.14,.48,temp));
   vec3 warm=mix(vec3(1.,.78,.35),vec3(.90,.11,.04),smoothstep(.55,.84,temp));
   c=mix(c,mix(cold,warm,smoothstep(.38,.59,temp)),mask*cmb);
  }
  c*=1.-.42*smoothstep(.35,.96,r);
  gl_FragColor=vec4(c,1.);
 }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shade)
  quad.frustumCulled = false
  quad.renderOrder = -10
  return { quad, uniforms }
}

export function planets() {
  const earth = new T.Group(),
    solar = new T.Group()
  const loader = new T.TextureLoader()
  const textures = ['daymap', 'nightmap', 'clouds'].map((file) => loader.load('/play/' + file + '.jpg'))
  const uniforms = {
    day: { value: textures[0] },
    night: { value: textures[1] },
    clouds: { value: textures[2] },
    alpha: { value: 1 },
  }
  earth.add(
    new T.Mesh(
      new T.SphereGeometry(0.92, 96, 64),
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        vertexShader: `
   varying vec2 st;varying vec3 n;
   void main(){st=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
   varying vec2 st;varying vec3 n;uniform sampler2D day,night,clouds;uniform float alpha;
   void main(){
    vec3 normal=normalize(n);
    float sun=dot(normal,normalize(vec3(-.84,.39,.21)));
    vec3 ground=mix(texture2D(day,st).rgb,vec3(.92,.95,.99),texture2D(clouds,st).r*.78);
    vec3 c=mix(texture2D(night,st).rgb*vec3(1.,.92,.78),ground*(.16+sqrt(max(0.,sun))),smoothstep(-.13,.18,sun));
    c+=vec3(.14,.47,1.)*pow(1.-max(0.,normal.z),3.)*(.7+.6*sun);
    gl_FragColor=vec4(c,alpha);
   }`,
      }),
    ),
  )
  const palette = [0xb9af9d, 0xfac58a, 0x4f95ff, 0xcd6742, 0xffbaa0, 0xe6c98f, 0x91ddff, 0x5889ff]
  const dots = palette.map((color, i) => {
    const r = 0.24 + i * 0.128
    const ring = new T.Mesh(
      new T.RingGeometry(r - 0.0017, r + 0.0017, 224),
      new T.MeshBasicMaterial({ color: 0x818fae, side: T.DoubleSide, transparent: true, opacity: 0.43 }),
    )
    const planet = new T.Mesh(
      new T.SphereGeometry([0.011, 0.02, 0.023, 0.015, 0.064, 0.053, 0.04, 0.038][i], 20, 16),
      new T.MeshStandardMaterial({ color, roughness: 0.64 }),
    )
    if (i === 5)
      planet.add(
        new T.Mesh(
          new T.RingGeometry(0.068, 0.084, 60),
          new T.MeshBasicMaterial({ color: 0xe6cc9e, side: T.DoubleSide }),
        ),
      )
    solar.add(ring, planet)
    return { planet, r }
  })
  solar.add(
    new T.PointLight(0xffe0bf, 1.8, 4),
    new T.Mesh(new T.SphereGeometry(0.105, 32, 24), new T.MeshBasicMaterial({ color: 0xffe6bc })),
  )
  const halo = new T.Mesh(
    new T.PlaneGeometry(0.83, 0.83),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p;void main(){gl_FragColor=vec4(vec3(1.,.46,.11)*1.6*exp(-9.*length(p)),1.);}',
    }),
  )
  solar.add(halo)
  return {
    earth,
    solar,
    uniforms,
    dispose: () => textures.forEach((t) => t.dispose()),
    update(t: number) {
      earth.rotation.y = -1.3 + t * 0.065
      solar.rotation.set(0.77, 0.14, 0.2)
      halo.quaternion.copy(solar.quaternion).invert()
      dots.forEach(({ planet, r }, i) => {
        const a = i * 2.42 + (t * 0.054) / r ** 1.5
        planet.position.set(r * Math.cos(a), r * Math.sin(a), 0)
        planet.rotation.x = 0.6
      })
    },
  }
}
