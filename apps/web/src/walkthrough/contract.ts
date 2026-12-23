import type { Group, WebGPURenderer } from 'three/webgpu'

export type Frame = {
  live?: Live
  p: number
  time: number
  dt: number
  compact: boolean
  level: number
  layer: number
}
export type Station = {
  group: Group
  update(frame: Frame): void
  dispose?(): void
  /** Local coordinates in [0,1], measured from the upper left. */
  stir?(index: number, x: number, y: number): void
}
export type Factory = (renderer: WebGPURenderer, light: boolean) => Station

export type Live = {
  events: readonly import('./schema').Beat[]
  tick: number
  focus?: string
  trace?: number
  config?: string
  votes?: readonly (boolean | null)[]
  race?: { first: import('./schema').Run; second: import('./schema').Run }
  waiting: boolean
  rejected: boolean
  approved: boolean
}
