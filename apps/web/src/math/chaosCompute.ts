/// <reference types="@webgpu/types" />

// Advance an independent numerical field on WebGPU. Only the latest complete
// frame crosses to the WebGL renderer. Never queue another while mapping.
export type FieldSolver = {
  step(
    source: Float32Array,
    params: Float32Array,
    passes: number,
    complete: (next: Float32Array) => void,
  ): void
  dispose(): void
}
export async function computeField(
  kernel: string,
  bytes: number,
  workgroups: [number, number],
  fallback: () => void,
): Promise<FieldSolver | undefined> {
  if (!navigator.gpu) return
  const adapter = await navigator.gpu.requestAdapter()
  if (!adapter) return
  const device = await adapter.requestDevice()
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    device.destroy()
  }
  function fail() {
    if (!disposed) {
      dispose()
      fallback()
    }
  }
  device.lost.then(fail)
  device.addEventListener('uncapturederror', fail)
  try {
    const shader = device.createShaderModule({ code: kernel })
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: shader, entryPoint: 'advance' },
    })
    const fields = [0, 1].map(() =>
      device.createBuffer({
        size: bytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
      }),
    )
    const read = device.createBuffer({
      size: bytes,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    const settings = device.createBuffer({
      size: 64,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    const groups = fields.map((input, i) =>
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [input, fields[1 - i], settings].map((buffer, binding) => ({
          binding,
          resource: { buffer },
        })),
      }),
    )
    return {
      dispose,
      async step(source, params, passes, complete) {
        if (disposed) return
        try {
          device.queue.writeBuffer(fields[0], 0, source.buffer as ArrayBuffer, source.byteOffset, bytes)
          device.queue.writeBuffer(
            settings,
            0,
            params.buffer as ArrayBuffer,
            params.byteOffset,
            params.byteLength,
          )
          const encoder = device.createCommandEncoder()
          const pass = encoder.beginComputePass()
          pass.setPipeline(pipeline)
          for (let j = 0; j < passes; j++) {
            pass.setBindGroup(0, groups[j % 2])
            pass.dispatchWorkgroups(...workgroups)
          }
          pass.end()
          encoder.copyBufferToBuffer(fields[passes % 2], 0, read, 0, bytes)
          device.queue.submit([encoder.finish()])
          await read.mapAsync(GPUMapMode.READ)
          if (!disposed) {
            const result = new Float32Array(read.getMappedRange()).slice()
            read.unmap()
            complete(result)
          }
        } catch {
          fail()
        }
      },
    }
  } catch {
    dispose()
    return
  }
}
