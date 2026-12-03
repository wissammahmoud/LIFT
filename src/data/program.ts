import type { Day, SeedSet, Slot, UserId } from '../lib/types'

export const CARDIO_PLAN = {
  minutes: 40,
  incline: { min: 5, max: 8, step: 0.5 },
  speed: { min: 3, max: 6, step: 0.5 },
}

const reps = (exerciseId: string, sets = 3): Slot => ({ exerciseId, sets, min: 8, max: 12 })
const lowPlank: Slot = { exerciseId: 'low-plank', sets: 2, min: 40, max: 60 }
const sidePlank: Slot = { exerciseId: 'side-plank', sets: 2, min: 20, max: 40 }

const day = (id: string, name: string, main: Slot[]): Day => ({
  id,
  name,
  warmup: [{ exerciseId: 'warmup', sets: 1, min: 1, max: 1 }],
  main,
  cooldown: [{ exerciseId: 'cooldown', sets: 1, min: 1, max: 1 }],
})

const WISSAM_PROGRAM: Day[] = [
  day('push', 'Push', [
    reps('inc-db-press'),
    reps('bench-press'),
    reps('chest-fly-machine'),
    reps('shoulder-db-press'),
    reps('db-lateral-raise'),
    reps('sa-cable-triceps'),
    lowPlank,
    sidePlank,
  ]),
  day('pull', 'Pull', [
    reps('lat-pulldown'),
    reps('narrow-cable-row'),
    reps('wide-cable-row'),
    reps('australian-pullup'),
    reps('rear-delt-fly'),
    reps('inc-db-curl'),
    lowPlank,
    sidePlank,
  ]),
  day('legs', 'Legs & Abs', [
    reps('squat'),
    reps('rdl'),
    reps('leg-extension'),
    reps('leg-curl'),
    reps('calf-raise'),
    reps('v-ups', 2),
    reps('bicycle-crunch'),
  ]),
  day('chest-back', 'Chest & Back', [
    reps('fly-low-high'),
    reps('flat-db-press'),
    reps('fly-high-low'),
    reps('narrow-lat-pulldown'),
    reps('db-row'),
    reps('wide-machine-row'),
    lowPlank,
    sidePlank,
  ]),
  day('arms', 'Arms', [
    reps('shoulder-press-machine'),
    reps('db-lateral-raise'),
    reps('face-pull'),
    reps('straight-bar-triceps'),
    reps('skull-crusher'),
    reps('preacher-curl'),
    reps('hammer-curl'),
    lowPlank,
    sidePlank,
  ]),
]

export const PROGRAMS: Record<UserId, Day[]> = {
  wissam: WISSAM_PROGRAM,
  joudi: [], // to be added when Joudi's program is shared
}

/** "20x12 20x12 25x10" -> sets. "-x12" means no added weight. */
function sets(text: string): SeedSet[] {
  return text.split(' ').map((s) => {
    const [w, r] = s.split('x')
    return { weight: w === '-' ? null : Number(w), reps: Number(r) }
  })
}

/**
 * Current weights copied from the reference screenshots of 3 December 2026.
 * Keyed by "day:exercise". Sets that were blank or off screen are left out,
 * so they pre-fill from the set above.
 */
export const BASELINES: Record<UserId, Record<string, SeedSet[]>> = {
  wissam: {
    'push:inc-db-press': sets('20x12 20x12 20x12'),
    'push:bench-press': sets('35x12 35x12'),
    'push:chest-fly-machine': sets('56x12 56x12'),
    'push:shoulder-db-press': sets('20x12 20x12 20x12'),
    'push:db-lateral-raise': sets('15x12 15x12 15x12'),
    'push:sa-cable-triceps': sets('10x12 10x12 10x12'),
    'push:low-plank': sets('-x60'),
    'push:side-plank': sets('-x20 -x20'),
    'pull:lat-pulldown': sets('49x10 49x10 49x10'),
    'pull:narrow-cable-row': sets('42x12 42x12 42x12'),
    'pull:wide-cable-row': sets('42x10 42x10 42x10'),
    'pull:australian-pullup': sets('-x12 -x12 -x10'),
    'pull:rear-delt-fly': sets('42x12 42x12 42x12'),
    'pull:inc-db-curl': sets('15x10 15x10'),
    'pull:low-plank': sets('-x60 -x60'),
    'pull:side-plank': sets('-x20 -x20'),
    'legs:squat': sets('35x10 35x10 35x10'),
    'legs:rdl': sets('30x12 30x12 30x12'),
    'legs:leg-extension': sets('42x12 42x12 42x12'),
    'legs:leg-curl': sets('50x12 50x12 50x12'),
    'legs:calf-raise': sets('50x12 50x12 50x12'),
    'legs:v-ups': sets('-x12 -x12'),
    'legs:bicycle-crunch': sets('-x12 -x12 -x12'),
    'chest-back:fly-low-high': sets('14x12 14x12 28x10'),
    'chest-back:flat-db-press': sets('20x12 20x12 25x12'),
    'chest-back:fly-high-low': sets('28x12 28x12 28x12'),
    'chest-back:narrow-lat-pulldown': sets('42x12 42x12 56x10'),
    'chest-back:db-row': sets('25x12 25x12 35x10'),
    'chest-back:wide-machine-row': sets('25x12 25x12 30x10'),
    'chest-back:low-plank': sets('-x60 -x60'),
    'chest-back:side-plank': sets('-x40 -x40'),
    'arms:shoulder-press-machine': sets('30x12 30x12 30x12'),
    'arms:db-lateral-raise': sets('15x10 15x10 15x10'),
    'arms:face-pull': sets('28x12 28x12 35x12'),
    'arms:straight-bar-triceps': sets('35x12 35x12 35x12'),
    'arms:skull-crusher': sets('15x12 15x12 15x12'),
    'arms:preacher-curl': sets('20x12 25x12 25x12'),
    'arms:hammer-curl': sets('15x12 15x12 15x10'),
    'arms:low-plank': sets('-x60 -x60'),
    'arms:side-plank': sets('-x40 -x40'),
  },
  joudi: {},
}

export const SEED_NOTES: Record<UserId, Record<string, string>> = {
  wissam: { 'australian-pullup': 'Level 8' },
  joudi: {},
}
