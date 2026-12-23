export type Decision = { prompt: string; value: string }
export type Policy = { preflight: boolean; brief: boolean; memory: boolean; definition?: 'gross' | 'net' }
export type Prompt = {
  id: string
  chapter: number
  question: string
  options: [string, string][]
  layer: number
}
export type Beat = {
  id: string
  tick: number
  kind: string
  actor: string
  chapter: number
  layer: number
  attempt: number
  text: string
  causes: string[]
  task?: string
  checks?: { id: string; source: number; output: number; day: number; sourceDay: number }[]
}
export type Run = { events: Beat[]; waiting?: Prompt; decisions: Decision[]; result?: number; ticks: number }
