import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { ChapterProps } from './shared'
const loading = () => <span className="math-caption">Preparing scene…</span>
export const scenes: ComponentType<ChapterProps>[] = [
  dynamic(() => import('./Infinity'), { ssr: false, loading }),
  dynamic(() => import('./Order'), { ssr: false, loading }),
  dynamic(() => import('./Chaos'), { ssr: false, loading }),
  dynamic(() => import('./Harmony'), { ssr: false, loading }),
  dynamic(() => import('./Dimensions'), { ssr: false, loading }),
  dynamic(() => import('./Emergence'), { ssr: false, loading }),
]

export const physicalScenes: ComponentType<ChapterProps>[] = [
  dynamic(() => import('../physics/Singularity'), { ssr: false, loading }),
  dynamic(() => import('../physics/Uncertainty'), { ssr: false, loading }),
  dynamic(() => import('../physics/Relativity'), { ssr: false, loading }),
  dynamic(() => import('../physics/Ripples'), { ssr: false, loading }),
  dynamic(() => import('../physics/Fields'), { ssr: false, loading }),
  dynamic(() => import('../physics/Cosmos'), { ssr: false, loading }),
]
