import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useEffect } from 'react'
import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

// Keep the intensity of overlapping particles in a floating-point target.
// Mip averages provide two radii of bloom without a full-size blur chain.
export default function Glow() {
  const { gl, size } = useThree()
  const passes = useMemo(() => {
    if (!gl.extensions.has('EXT_color_buffer_float')) return
    const target = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
    const film = new T.ShaderMaterial({
      uniforms: { photo: { value: target.texture } },
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st; void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 st; uniform sampler2D photo;
    void main(){
      vec4 base=texture2D(photo,st);
      vec3 bloom=textureLod(photo,st,3.4).rgb*.27+textureLod(photo,st,5.1).rgb*.19;
      vec3 color=base.rgb+bloom;
      vec3 soft=min(color,vec3(.73))+.27*(1.-exp(-max(color-.73,0.)/.27));
      gl_FragColor=vec4(soft,min(1.,base.a+max(bloom.r,max(bloom.g,bloom.b))));
    }`,
    })
    return { target, film, quad: new FullScreenQuad(film) }
  }, [gl])
  useEffect(() => {
    if (!passes) return
    const ratio = Math.min(gl.getPixelRatio(), Math.sqrt(2300000 / (size.width * size.height)))
    passes.target.setSize(
      Math.max(1, Math.floor(size.width * ratio)),
      Math.max(1, Math.floor(size.height * ratio)),
    )
  }, [gl, passes, size])
  useEffect(
    () => () => {
      passes?.quad.dispose()
      passes?.film.dispose()
      passes?.target.dispose()
    },
    [passes],
  )
  useFrame(({ scene, camera }) => {
    if (!passes) {
      gl.render(scene, camera)
      return
    }
    gl.setRenderTarget(passes.target)
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    passes.quad.render(gl)
  }, 1)
  return null
}
