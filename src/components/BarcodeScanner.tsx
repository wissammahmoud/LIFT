import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { createReader, frameOf } from '../lib/barcodeReader'

const TYPE_INSTEAD = 'Type the number under the bars instead.'
/** The camera picked with the switch button, which is opened first from then on. */
const SAVED = 'lift-scan-camera'

declare const __BUILD__: string

type Abilities = { zoom?: { min: number; max: number }; torch?: boolean }
type Open = (which: MediaTrackConstraints) => Promise<MediaStream>
type Opened = { stream: MediaStream; how: string }

const FRONT = /front|user|facetime/i
const BACK = /back|rear|environment/i

/** A phone takes a moment to let go of a camera, so a scanner opened right after another waits. */
let closedAt = 0

const wait = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)))
const stop = (stream: MediaStream) => stream.getTracks().forEach((t) => t.stop())
const videoOf = (stream?: MediaStream) => stream?.getVideoTracks()[0]
const isFront = (track?: MediaStreamTrack) => !!track && (track.getSettings().facingMode === 'user' || FRONT.test(track.label))

/** The plain back camera first; the other back lenses are made for wide views or far away. */
const rank = (d: MediaDeviceInfo) =>
  FRONT.test(d.label) ? 4 : /^back camera$/i.test(d.label) ? 0 : /ultra|telephoto/i.test(d.label) ? 2 : BACK.test(d.label) ? 1 : 3

async function cameras(): Promise<MediaDeviceInfo[]> {
  try {
    const all = await navigator.mediaDevices.enumerateDevices()
    return all.filter((d) => d.kind === 'videoinput' && d.deviceId).sort((a, b) => rank(a) - rank(b))
  } catch {
    return []
  }
}

/** Opens a camera, or gives null when it will not open. A refused permission stops everything. */
async function attempt(open: Open, which: MediaTrackConstraints): Promise<MediaStream | null> {
  try {
    return await open(which)
  } catch (e) {
    if ((e as Error).name === 'NotAllowedError') throw e
    return null
  }
}

/**
 * Opens a camera on the back of the phone. Browsers differ in which camera they give for the same
 * request, so the ways of asking are tried in turn, and a camera that faces the user is closed again.
 */
async function openBackCamera(open: Open, gone: () => boolean): Promise<Opened> {
  await wait(closedAt + 300 - performance.now())
  const tried = new Set<string>()
  const check = async (which: MediaTrackConstraints, how: string, again = false): Promise<Opened | null> => {
    if (gone()) throw new Error('Closed')
    let stream = await attempt(open, which)
    if (!stream && again && !gone()) {
      await wait(400)
      stream = await attempt(open, which)
    }
    if (!stream) return null
    // The scanner was closed meanwhile, so no other camera is tried either.
    if (gone()) {
      stop(stream)
      throw new Error('Closed')
    }
    const track = videoOf(stream)
    tried.add(track?.getSettings().deviceId ?? '')
    if (!isFront(track)) return { stream, how }
    // A phone opens one camera at a time, so this one is closed before the next is tried.
    stop(stream)
    await wait(250)
    return null
  }

  const saved = localStorage.getItem(SAVED)
  const found =
    (saved && (await check({ deviceId: { exact: saved } }, 'saved'))) ||
    // How the scanner first asked, which gave the back camera.
    (await check({ facingMode: { ideal: 'environment' } }, 'auto', true))
  if (found) return found
  // Some browsers give the front camera for that, so every other camera is tried by its id.
  for (const d of await cameras()) {
    if (tried.has(d.deviceId) || FRONT.test(d.label)) continue
    const next = await check({ deviceId: { exact: d.deviceId } }, 'list')
    if (next) return next
  }
  const strict = await check({ facingMode: { exact: 'environment' } }, 'exact')
  if (strict) return strict
  // Only a camera facing the user, as on many laptops; the screen offers to switch.
  const any = await attempt(open, {})
  if (any) return { stream: any, how: 'only' }
  throw Object.assign(new Error('No camera'), { name: 'NotFoundError' })
}

/** Live camera picture that reports product barcodes while `reading` is true. */
export default function BarcodeScanner({ reading, onCode }: { reading: boolean; onCode: (code: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const report = useRef(onCode)
  report.current = onCode
  const wanted = useRef(reading)
  wanted.current = reading
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(0)
  const [details, setDetails] = useState('')
  /** Undefined when the phone does not let a web page use its light. */
  const [torch, setTorch] = useState<boolean>()
  const [front, setFront] = useState(false)
  const [many, setMany] = useState(false)
  const [switching, setSwitching] = useState(false)
  const track = useRef<MediaStreamTrack>(undefined)
  const flip = useRef<() => void>(() => {})
  const tune = (setting: object) => {
    track.current?.applyConstraints({ advanced: [setting as MediaTrackConstraintSet] }).catch(() => {})
  }

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(`The camera only works on the secure (https) site. ${TYPE_INSTEAD}`)
      return
    }
    // A new video element each run, so closing one camera session never blanks the next.
    const video = document.createElement('video')
    video.muted = true
    video.setAttribute('playsinline', '')
    box.current!.prepend(video)
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })!

    // Several readers work side by side, leaving one core for the screen.
    const readers = Array.from({ length: Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)) }, createReader)
    // Each gets a blank picture now, so it is ready by the time the camera is.
    const ready = readers.map((r) => r.read(new ImageData(8, 8)))

    let stream: MediaStream | undefined
    const timers: number[] = []
    let over = false
    let busy = false
    let seen = { code: '', at: 0 }
    let quietUntil = 0
    const release = () => {
      if (stream) stop(stream)
      stream = undefined
    }

    // The kinds of look take turns: the target square in full detail, the whole picture, and the
    // square turned by 45 degrees for a barcode held diagonally.
    const looks = [
      { longest: 1080, middle: 0.75 },
      { longest: 1280, inverted: true },
      { longest: 1080, middle: 0.75 },
      { longest: 900, middle: 0.9, turn: Math.PI / 4 },
    ]
    let count = 0
    let began = 0
    let how = ''
    let found = 0
    // Small print under the controls, so a screenshot says which camera is in use.
    const describe = (rate = '') =>
      [(track.current?.label || 'camera').slice(0, 24), `${video.videoWidth}×${video.videoHeight}`, how, `${found} cams`, rate, `v${__BUILD__}`]
        .filter(Boolean)
        .join(' · ')

    const look = async (index: number) => {
      let wait = 60
      if (wanted.current && video.videoWidth && stream && performance.now() >= quietUntil) {
        wait = 10
        if (video.paused) video.play().catch(() => {})
        const kind = looks[count++ % looks.length]
        const reading = await readers[index].read(frameOf(context, video, video.videoWidth, video.videoHeight, kind), !!kind.inverted)
        if (over) return
        const now = performance.now()
        const seconds = (now - began) / 1000
        // Refreshed once scanning drags on.
        if (seconds > 8) setDetails(describe(`${(count / seconds).toFixed(1)}/s`))
        if ('failed' in reading) {
          over = true
          setError(`The barcode reader could not load. ${TYPE_INSTEAD}`)
          return release()
        }
        const { code } = reading
        // Another reader may have just reported this packet.
        if (wanted.current && code && now >= quietUntil) {
          // Short codes are easier to misread, so they must be seen twice, a moment apart.
          if (code.length > 8 || (code === seen.code && now - seen.at > 80)) {
            seen = { code: '', at: 0 }
            quietUntil = now + 800
            navigator.vibrate?.(60)
            report.current(code)
          } else if (code !== seen.code) seen = { code, at: now }
        }
      }
      if (!over) timers[index] = window.setTimeout(look, wait, index)
    }

    const camera: Open = (which) => navigator.mediaDevices.getUserMedia({ video: { ...which, width: { ideal: 1920 }, height: { ideal: 1080 } } })

    const show = async (opened: Opened) => {
      stream = opened.stream
      how = opened.how
      track.current = videoOf(stream)
      setFront(isFront(track.current))
      // Not every phone offers these; the ones that do keep small print sharp.
      tune({ focusMode: 'continuous' })
      const can = track.current?.getCapabilities?.() as Abilities | undefined
      setTorch(can?.torch ? false : undefined)
      setZoom(can?.zoom && can.zoom.max >= 2 ? 1 : 0)
      video.srcObject = stream
      await video.play()
      began = performance.now()
      count = 0
      const list = await cameras()
      found = list.length
      setMany(list.length !== 1)
      if (!over) setDetails(describe())
    }

    const failed = (e: Error) => {
      if (over) return
      release()
      setError(
        e.name === 'NotAllowedError'
          ? `Camera permission was refused. ${TYPE_INSTEAD}`
          : e.name === 'NotFoundError'
            ? `No camera found. ${TYPE_INSTEAD}`
            : `The camera could not start. ${TYPE_INSTEAD}`,
      )
    }

    openBackCamera(camera, () => over)
      .then(async (opened) => {
        if (over) return stop(opened.stream)
        await show(opened)
        await Promise.all(ready)
        if (!over) readers.forEach((_, i) => look(i))
      })
      .catch(failed)

    // Goes to the next camera on the back, or the next of any camera when they have no names.
    flip.current = async () => {
      if (busy || !stream) return
      busy = true
      setSwitching(true)
      const was = track.current
      const current = was?.getSettings().deviceId
      const list = await cameras()
      const backs = list.filter((d) => !FRONT.test(d.label))
      const choices = backs.some((d) => d.deviceId !== current) ? backs : list
      const at = choices.findIndex((d) => d.deviceId === current)
      release()
      await wait(250)
      let next: MediaStream | null = null
      try {
        for (let step = 1; step <= choices.length && !next; step++) {
          const d = choices[(at + step) % choices.length]
          if (d.deviceId === current) continue
          next = await attempt(camera, { deviceId: { exact: d.deviceId } })
          if (!next) await wait(250)
        }
        next ??= await attempt(camera, { facingMode: { exact: isFront(was) ? 'environment' : 'user' } })
        next ??= await attempt(camera, {})
        if (over) return next && stop(next)
        if (!next) throw new Error('No camera')
        const id = videoOf(next)?.getSettings().deviceId
        if (id) localStorage.setItem(SAVED, id)
        await show({ stream: next, how: 'picked' })
      } catch (e) {
        failed(e as Error)
      } finally {
        busy = false
        setSwitching(false)
      }
    }

    return () => {
      over = true
      timers.forEach(clearTimeout)
      readers.forEach((r) => r.close())
      release()
      closedAt = performance.now()
      video.remove()
    }
  }, [])

  return (
    <div className="camera" ref={box}>
      {front && !error && !switching && (
        <button className="btn primary camera-back" onClick={() => flip.current()}>
          <Icon name="flip" size={20} /> Use the back camera
        </button>
      )}
      {!error && (
        <div className="camera-tools">
          {many && (
            <button onClick={() => flip.current()} disabled={switching} aria-label="Switch camera">
              <Icon name="flip" size={24} />
            </button>
          )}
          {zoom > 0 && (
            <button
              onClick={() => {
                const next = zoom === 2 ? 1 : 2
                tune({ zoom: next })
                setZoom(next)
              }}
              aria-label={`Zoom ${zoom} times. Change zoom`}
            >
              {zoom}×
            </button>
          )}
          {torch !== undefined && (
            <button
              className={torch ? 'torch on' : 'torch'}
              onClick={() => {
                tune({ torch: !torch })
                setTorch(!torch)
              }}
              aria-pressed={torch}
            >
              Light
            </button>
          )}
        </div>
      )}
      {details && reading && !error && <p className="camera-info">{details}</p>}
      {error && (
        <p className="camera-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
