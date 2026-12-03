import type { Exercise, Muscle } from '../lib/types'

type Extra = Partial<Pick<Exercise, 'kind' | 'perHand' | 'bw' | 'sides'>>

function ex(
  id: string,
  name: string,
  primary: Muscle[],
  secondary: Muscle[],
  tips: string[],
  avoid: string[],
  extra: Extra = {},
): Exercise {
  return { id, name, primary, secondary, tips, avoid, kind: 'reps', ...extra }
}

const LIST: Exercise[] = [
  ex('warmup', 'Warm-up routine, 5–10 min', [], [], [
    'Start with 5 minutes of easy cardio to raise your temperature.',
    'Rotator cuff work with a light band: 15 reps, 2 rounds each side.',
    'Do one or two light sets of your first exercise before the working sets.',
  ], ['Stretching hard on cold muscles.', 'Turning the warm-up into a workout.'], { kind: 'routine' }),
  ex('cooldown', 'Cool down and stretch', [], [], [
    'Slow your breathing: in through the nose, long breath out.',
    'Hold each stretch for 20–30 seconds on the muscles you just trained.',
  ], ['Bouncing in a stretch.'], { kind: 'routine' }),

  // Push
  ex('inc-db-press', 'Incline DB chest press', ['chest'], ['frontDelts', 'triceps'], [
    'Bench at about 30–45°.',
    'Elbows about 45° from your body, not flared straight out.',
    'Proud chest: pull the shoulder blades back and down into the bench.',
    'Lower until the dumbbells are beside the upper chest, then press up and slightly in.',
  ], ['Elbows flared to 90°.', 'Clanking the dumbbells together at the top.', 'Lifting the hips off the bench.'], { perHand: true }),
  ex('bench-press', 'Bench press', ['chest'], ['triceps', 'frontDelts'], [
    'Eyes under the bar, feet planted firmly.',
    'Proud chest, shoulder blades squeezed together.',
    'Elbows about 45° from your body.',
    'Touch the lower chest, then press up and slightly back.',
  ], ['Bouncing the bar off your chest.', 'Wrists bent backwards.', 'Training heavy without a spotter or safety pins.']),
  ex('chest-fly-machine', 'Chest fly machine', ['chest'], ['frontDelts'], [
    'Set the seat so your hands are level with mid chest.',
    'Keep a soft, fixed bend in the elbows.',
    'Proud chest, back flat on the pad.',
    'Squeeze for a second in front, open slowly.',
  ], ['Shoulders rolling forward.', 'Letting the stack slam back.']),
  ex('shoulder-db-press', 'Shoulder DB press', ['frontDelts'], ['sideDelts', 'triceps'], [
    'Back supported, ribs down.',
    'Elbows slightly in front of the body, about 45° forward, not straight out.',
    'Press until arms are nearly straight, lower to ear level.',
  ], ['Arching the lower back to push the weight up.', 'Half reps at the top.'], { perHand: true }),
  ex('db-lateral-raise', 'DB lateral raises', ['sideDelts'], ['traps'], [
    'Slight forward lean, soft elbows.',
    'Lead with the elbows and raise to shoulder height.',
    'Lower slowly: 2 to 3 seconds.',
  ], ['Swinging the torso.', 'Shrugging the shoulders up to the ears.'], { perHand: true }),
  ex('sa-cable-triceps', 'Single arm cable triceps extension', ['triceps'], [], [
    'Pin the elbow close to your side or head and keep it still.',
    'Straighten fully and squeeze.',
    'Match reps on both arms, weaker arm first.',
  ], ['Moving the elbow or twisting the body.'], { perHand: true }),
  ex('low-plank', 'Low plank', ['abs'], ['obliques', 'lowerBack', 'frontDelts'], [
    'Elbows directly under the shoulders.',
    'Straight line from head to heels.',
    'Tuck the hips slightly, squeeze glutes and brace as if about to be poked.',
    'Keep breathing.',
  ], ['Hips sagging.', 'Hips piked high.', 'Holding your breath.'], { kind: 'time', bw: { share: 0.65, defaultOn: true } }),
  ex('side-plank', 'Side plank', ['obliques'], ['abs', 'sideDelts'], [
    'Elbow under the shoulder.',
    'Lift the hips so your body forms a straight line.',
    'Do both sides for the same time.',
  ], ['Hips dropping.', 'Rolling forward or back.'], { kind: 'time', sides: true, bw: { share: 0.5, defaultOn: true } }),

  // Pull
  ex('lat-pulldown', 'Lat pull down', ['lats'], ['biceps', 'upperBack'], [
    'Proud chest, slight lean back.',
    'Drive the elbows down toward your back pockets.',
    'Bar to upper chest, then a full stretch at the top.',
  ], ['Pulling behind the neck.', 'Rocking the whole body.']),
  ex('narrow-cable-row', 'Narrow grip cable rows', ['lats', 'upperBack'], ['biceps', 'rearDelts'], [
    'Straight back, chest up, soft knees.',
    'Pull the handle to your lower ribs, elbows close.',
    'Squeeze the shoulder blades, then reach forward under control.',
  ], ['Rounding the lower back.', 'Swinging to move the weight.']),
  ex('wide-cable-row', 'Wide grip cable rows', ['upperBack'], ['lats', 'rearDelts', 'biceps'], [
    'Straight back, proud chest.',
    'Elbows about 45–60° from the body.',
    'Pull to the upper stomach and pause.',
  ], ['Shrugging.', 'Leaning far back.']),
  ex('australian-pullup', 'Australian pull-ups', ['upperBack', 'lats'], ['biceps', 'rearDelts', 'abs'], [
    'Body straight like a plank, heels on the floor.',
    'Proud chest toward the bar.',
    'The lower the bar, the harder it gets.',
  ], ['Hips sagging.', 'Only moving halfway.'], { bw: { share: 0.6, defaultOn: true } }),
  ex('rear-delt-fly', 'Rear delt fly machine', ['rearDelts'], ['upperBack', 'traps'], [
    'Chest against the pad, arms level with shoulders.',
    'Soft elbows, sweep the arms wide.',
    'Pause when your arms are in line with your body.',
  ], ['Using the traps to shrug the weight.', 'Going too heavy to control.']),
  ex('inc-db-curl', 'Incline bench DB biceps curls', ['biceps'], ['forearms'], [
    'Bench at about 45–60°, arms hanging straight down.',
    'Elbows stay still and slightly behind the body.',
    'Full stretch at the bottom.',
  ], ['Elbows drifting forward.', 'Swinging.'], { perHand: true }),

  // Legs and abs
  ex('squat', 'Barbell squats', ['quads', 'glutes'], ['hamstrings', 'adductors', 'lowerBack'], [
    'Straight back, proud chest, brace before you descend.',
    'Feet about shoulder width, toes slightly out.',
    'Knees follow the toes; go to at least parallel if you can.',
    'Drive through the middle of your feet.',
  ], ['Knees caving in.', 'Heels lifting.', 'Rounding the back at the bottom.'], { bw: { share: 0.85, defaultOn: false } }),
  ex('rdl', 'RDLs', ['hamstrings', 'glutes'], ['lowerBack', 'forearms'], [
    'Straight back from start to finish.',
    'Soft knees, push the hips back.',
    'Bar stays close to your legs.',
    'Stop when you feel a strong hamstring stretch, then drive the hips forward.',
  ], ['Rounding the back.', 'Turning it into a squat.']),
  ex('leg-extension', 'Leg extension', ['quads'], [], [
    'Knee joint in line with the machine pivot.',
    'Straighten and squeeze for a second.',
    'Lower slowly.',
  ], ['Kicking the weight up.', 'Hips lifting off the seat.']),
  ex('leg-curl', 'Leg curl', ['hamstrings'], ['calves'], [
    'Pad just above the heels.',
    'Curl fully and control the way back.',
    'Keep your hips pressed into the seat.',
  ], ['Using momentum.']),
  ex('calf-raise', 'Seated calf raises', ['calves'], [], [
    'Balls of the feet on the edge.',
    'Deep stretch at the bottom, pause, then up as high as possible.',
  ], ['Bouncing through short reps.']),
  ex('v-ups', 'Abs: V-ups', ['abs'], ['obliques'], [
    'Start long, lower back gently pressed down.',
    'Lift legs and torso together and reach for your toes.',
    'Lower with control.',
  ], ['Pulling on the neck.', 'Dropping on the way down.'], { bw: { share: 0.5, defaultOn: true } }),
  ex('bicycle-crunch', 'Bicycle crunches', ['abs', 'obliques'], [], [
    'Lower back pressed into the floor.',
    'Rotate the shoulder toward the opposite knee.',
    'Slow beats fast.',
  ], ['Yanking the head.', 'Pedalling too quickly.'], { bw: { share: 0.3, defaultOn: true } }),

  // Chest and back
  ex('fly-low-high', 'Chest fly: low to high', ['chest'], ['frontDelts'], [
    'Cables set low, one foot forward.',
    'Soft elbows, proud chest.',
    'Sweep up and in to chin height.',
  ], ['Bending and pressing the arms.', 'Shrugging.']),
  ex('flat-db-press', 'Flat DB press', ['chest'], ['triceps', 'frontDelts'], [
    'Shoulder blades back and down, proud chest.',
    'Elbows about 45° from your body.',
    'Lower to chest level, press up and slightly in.',
  ], ['Elbows flared.', 'Losing tension at the bottom.'], { perHand: true }),
  ex('fly-high-low', 'Cable chest fly: high to low', ['chest'], ['frontDelts', 'triceps'], [
    'Cables set high, slight forward lean.',
    'Soft elbows, bring the hands down toward your hips.',
    'Squeeze, then open slowly.',
  ], ['Rounding the shoulders.', 'Using body weight to push.']),
  ex('narrow-lat-pulldown', 'Narrow grip lat pull down', ['lats'], ['biceps', 'upperBack'], [
    'Proud chest, slight lean back.',
    'Elbows close, pull the handle to the upper chest.',
    'Full stretch overhead.',
  ], ['Leaning back so far it becomes a row.']),
  ex('db-row', 'DB rows', ['lats', 'upperBack'], ['biceps', 'rearDelts'], [
    'Flat, straight back, one hand supported.',
    'Pull the elbow toward your hip.',
    'Let the arm stretch fully at the bottom.',
  ], ['Twisting the torso open.', 'Curling instead of rowing.'], { perHand: true }),
  ex('wide-machine-row', 'Wide grip machine rows', ['upperBack'], ['lats', 'rearDelts', 'biceps'], [
    'Chest on the pad, proud and tall.',
    'Elbows about 45–60° out.',
    'Squeeze the shoulder blades together.',
  ], ['Lifting the chest off the pad to cheat.']),

  // Arms
  ex('shoulder-press-machine', 'Shoulder press machine', ['frontDelts'], ['sideDelts', 'triceps'], [
    'Seat set so handles start at shoulder height.',
    'Back flat on the pad, ribs down.',
    'Press without locking the elbows hard.',
  ], ['Arching away from the pad.']),
  ex('face-pull', 'Face pull', ['rearDelts'], ['traps', 'upperBack'], [
    'Rope at face height.',
    'Pull toward your forehead with elbows high.',
    'Finish with hands beside your ears and squeeze.',
  ], ['Leaning back to move too much weight.']),
  ex('straight-bar-triceps', 'Straight bar triceps extension', ['triceps'], ['forearms'], [
    'Elbows pinned to your sides.',
    'Straight back, slight lean forward.',
    'Straighten fully, return to about 90°.',
  ], ['Elbows flaring or drifting forward.']),
  ex('skull-crusher', 'Triceps barbell skull crusher', ['triceps'], ['forearms'], [
    'Upper arms angled slightly back and kept still.',
    'Lower the bar toward your forehead or just behind it.',
    'Elbows stay narrow.',
  ], ['Elbows flaring wide.', 'Turning it into a press.']),
  ex('preacher-curl', 'Preacher curl', ['biceps'], ['forearms'], [
    'Armpits snug over the pad.',
    'Lower until arms are almost straight.',
    'Curl without lifting the elbows.',
  ], ['Snapping the elbows straight at the bottom.']),
  ex('hammer-curl', 'DB hammer curls', ['biceps', 'forearms'], [], [
    'Palms facing each other.',
    'Elbows by your sides, proud chest.',
    'Lower slowly.',
  ], ['Swinging the hips.'], { perHand: true }),

  // Extras for swapping or adding mid-workout
  ex('machine-chest-press', 'Machine chest press', ['chest'], ['triceps', 'frontDelts'], ['Handles at mid chest.', 'Elbows about 45°.', 'Proud chest.'], ['Shoulders rolling forward.']),
  ex('push-up', 'Push-ups', ['chest'], ['triceps', 'frontDelts', 'abs'], ['Body in a straight line.', 'Elbows about 45°.'], ['Hips sagging.'], { bw: { share: 0.65, defaultOn: true } }),
  ex('dips', 'Dips', ['triceps', 'chest'], ['frontDelts'], ['Proud chest.', 'Lower to about 90° at the elbow.'], ['Shrugging into the shoulders.'], { bw: { share: 0.95, defaultOn: true } }),
  ex('pull-up', 'Pull-ups', ['lats'], ['biceps', 'upperBack'], ['Start from a full hang.', 'Chest to the bar.'], ['Kipping.'], { bw: { share: 1, defaultOn: true } }),
  ex('barbell-row', 'Barbell rows', ['upperBack', 'lats'], ['biceps', 'lowerBack'], ['Straight back, hinge to about 45°.', 'Bar to lower ribs.'], ['Rounding the back.']),
  ex('deadlift', 'Deadlift', ['glutes', 'hamstrings'], ['lowerBack', 'traps', 'quads', 'forearms'], ['Straight back, brace hard.', 'Bar close to the shins.'], ['Jerking the bar off the floor.']),
  ex('leg-press', 'Leg press', ['quads', 'glutes'], ['hamstrings'], ['Lower back stays on the pad.', 'Knees follow the toes.'], ['Locking the knees hard.']),
  ex('lunges', 'DB lunges', ['quads', 'glutes'], ['hamstrings', 'adductors'], ['Tall torso.', 'Back knee toward the floor.'], ['Front knee caving in.'], { perHand: true, bw: { share: 0.85, defaultOn: false } }),
  ex('hip-thrust', 'Hip thrust', ['glutes'], ['hamstrings'], ['Chin tucked.', 'Squeeze at the top.'], ['Over-arching the back.']),
  ex('rope-pushdown', 'Rope triceps pushdown', ['triceps'], [], ['Elbows pinned.', 'Split the rope at the bottom.'], ['Elbows moving.']),
  ex('ez-curl', 'EZ bar curl', ['biceps'], ['forearms'], ['Elbows by your sides.', 'Full range.'], ['Swinging.']),
  ex('cable-crunch', 'Cable crunch', ['abs'], ['obliques'], ['Curl the ribs toward the hips.'], ['Sitting back with the hips.']),
  ex('leg-raise', 'Hanging leg raises', ['abs'], ['forearms'], ['Tilt the hips up at the top.'], ['Swinging.'], { bw: { share: 0.45, defaultOn: true } }),
]

export const EXERCISES: Record<string, Exercise> = Object.fromEntries(LIST.map((e) => [e.id, e]))
export const LIBRARY = LIST.filter((e) => e.kind !== 'routine')
