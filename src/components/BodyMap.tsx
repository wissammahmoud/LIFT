/**
 * Front and back muscle figure. Shape data comes from react-native-body-highlighter
 * (MIT, © 2022 ELABBASSI Hicham); colouring, silhouette and animation are our own.
 */
import { memo } from 'react'
import { motion } from 'motion/react'
import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront'
import { bodyBack } from 'react-native-body-highlighter/dist/assets/bodyBack'
import { bodyFemaleFront } from 'react-native-body-highlighter/dist/assets/bodyFemaleFront'
import { bodyFemaleBack } from 'react-native-body-highlighter/dist/assets/bodyFemaleBack'
import type { Figure, Muscle } from '../lib/types'

type Side = 'front' | 'back'
interface Part {
  slug?: string
  path?: { common?: string[]; left?: string[]; right?: string[] }
}

const FIGURES: Record<Figure, Record<Side, { viewBox: string; parts: Part[] }>> = {
  male: {
    front: { viewBox: '0 0 724 1448', parts: bodyFront },
    back: { viewBox: '724 0 724 1448', parts: bodyBack },
  },
  female: {
    front: { viewBox: '-50 -40 734 1538', parts: bodyFemaleFront },
    back: { viewBox: '756 0 774 1448', parts: bodyFemaleBack },
  },
}

const REGIONS: Record<Side, Record<string, Muscle[]>> = {
  front: {
    chest: ['chest'],
    obliques: ['obliques'],
    abs: ['abs'],
    biceps: ['biceps'],
    triceps: ['triceps'],
    trapezius: ['traps'],
    deltoids: ['frontDelts', 'sideDelts'],
    forearm: ['forearms'],
    adductors: ['adductors'],
    quadriceps: ['quads'],
    calves: ['calves'],
  },
  back: {
    trapezius: ['traps'],
    deltoids: ['rearDelts', 'sideDelts'],
    'upper-back': ['upperBack', 'lats'],
    'lower-back': ['lowerBack'],
    triceps: ['triceps'],
    forearm: ['forearms'],
    gluteal: ['glutes'],
    adductors: ['adductors'],
    hamstring: ['hamstrings'],
    calves: ['calves'],
  },
}

/** Shin muscles are drawn but never trained directly, so they stay grey. */
const ALWAYS_GREY = ['tibialis']

const PALE = [0xff, 0xd6, 0xd6]
const HOT = [0xff, 0x3b, 0x2e]
export const UNTRAINED = '#9e9e9e'

export function heat(value: number, max: number): string {
  if (value <= 0) return UNTRAINED
  const t = Math.min(1, value / max)
  return '#' + PALE.map((p, i) => Math.round(p + (HOT[i] - p) * t).toString(16).padStart(2, '0')).join('')
}

const paths = (p: Part) => [...(p.path?.common ?? []), ...(p.path?.left ?? []), ...(p.path?.right ?? [])]

function View({
  figure,
  side,
  values,
  max,
  animated,
}: {
  figure: Figure
  side: Side
  values: Partial<Record<Muscle, number>>
  max: number
  animated: boolean
}) {
  const { viewBox, parts } = FIGURES[figure][side]
  let order = 0
  return (
    <svg viewBox={viewBox} role="img" aria-label={`Muscles worked, ${side} view`}>
      {/* thick dark strokes behind every shape merge into a solid silhouette */}
      <g className="silhouette" strokeWidth={17} strokeLinejoin="round">
        {parts.flatMap((p, i) => paths(p).map((d, j) => <path key={`${i}-${j}`} d={d} />))}
      </g>
      {parts.map((p, i) => {
        const muscles = REGIONS[side][p.slug ?? '']
        if (!muscles && !ALWAYS_GREY.includes(p.slug ?? '')) return null
        const value = Math.max(0, ...(muscles ?? []).map((m) => values[m] ?? 0))
        const fill = heat(value, max)
        const lit = value > 0
        const delay = lit ? 0.25 + order++ * 0.09 : 0
        return (
          <motion.g
            key={i}
            initial={animated ? { fill: UNTRAINED, opacity: lit ? 0.4 : 1 } : false}
            animate={{ fill, opacity: 1 }}
            transition={{ delay, duration: 0.45 }}
          >
            {paths(p).map((d, j) => (
              <path key={j} d={d} />
            ))}
          </motion.g>
        )
      })}
    </svg>
  )
}

function BodyMap({
  figure,
  values,
  max,
  animated = true,
  className = '',
}: {
  figure: Figure
  values: Partial<Record<Muscle, number>>
  max: number
  animated?: boolean
  className?: string
}) {
  return (
    <div className={'bodymap ' + className}>
      <View figure={figure} side="front" values={values} max={max} animated={animated} />
      <View figure={figure} side="back" values={values} max={max} animated={animated} />
    </div>
  )
}

export default memo(BodyMap)

export function HeatLegend({ max, unit }: { max: number; unit: string }) {
  return (
    <div className="heat-legend">
      <i style={{ background: UNTRAINED }} />
      <span>0</span>
      <div style={{ background: `linear-gradient(90deg, ${heat(0.01, 1)}, ${heat(1, 1)})` }} />
      <span>
        ≥{max} {unit}
      </span>
    </div>
  )
}
