import { useEffect, useRef, useState } from 'react'
import { createReader, frameOf } from '../lib/barcodeReader'

const TYPE_INSTEAD = 'Type the number under the bars instead.'

declare const __BUILD__: string

type Abilities = { zoom?: { min: number; max: number }; torch?: boolean }

const MANY_LENSES = /back (triple|dual wide|dual) camera/i
const BACK = /back|rear|environment/i
const SMALL_LENS = /ultra|telephoto/i

type Open = (which: MediaTrackConstraints) => Promise<MediaStream>

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const stop = (stream: MediaStream) => stream.getTracks().forEach((t) => t.stop())
const onFront = (stream: MediaStream) => {
  const track = stream.getVideoTracks()[0]
  return track?.getSettings().facingMode === 'user' || /front|user|facetime/i.test(track?.label ?? '')
}

/** Tries a camera a few times, because a phone takes a moment to let go of the one before. */
async function retry(open: Open, which: MediaTrackConstraints): Promise<MediaStream | null> {
  for (const pause of [150, 400, 800]) {
    await wait(pause)
    try {
      const stream = await open(which)
      if (!onFront(stream)) return stream
      stop(stream)
    } catch {
      /* try again */
    }
  }
  return null
}

/**
 * Opens a camera on the back of the phone, never the front one when a back one exists. iPhones
 * with several back lenses also offer them as one camera that changes lens by itself when
 * something is close, which keeps small barcodes sharp; that one is used when it opens.
 */
async function openBackCamera(open: Open): Promise<MediaStream> {
  let first: MediaStream
  try {
    first = await open({ facingMode: { exact: 'environment' } })
  } catch (e) {
    if ((e as Error).name === 'NotAllowedError') throw e
    // No camera counts as a back one, as on a computer.
    first = await open({})
  }
  let backs: MediaDeviceInfo[] = []
  try {
    // Camera names are only given out once the camera has been allowed, which it now is.
    backs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput' && BACK.test(d.label))
  } catch {
    /* keep what was opened */
  }
  const front = onFront(first)
  const better = backs.find((d) => MANY_LENSES.test(d.label)) ?? (front ? (backs.find((d) => !SMALL_LENS.test(d.label)) ?? backs[0]) : undefined)
  if (!better || first.getVideoTracks()[0]?.getSettings().deviceId === better.deviceId) return first
  // A phone lets one request use its camera at a time, so the first is let go before the next.
  stop(first)
  const switched = (await retry(open, { deviceId: { exact: better.deviceId } })) ?? (await retry(open, { facingMode: { exact: 'environment' } }))
  if (switched) return switched
  if (backs.length) throw new Error('back camera')
  return open({})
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
  const track = useRef<MediaStreamTrack>(undefined)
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
    let seen = { code: '', at: 0 }
    let quietUntil = 0
    const release = () => stream?.getTracks().forEach((t) => t.stop())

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

    const look = async (index: number) => {
      let wait = 60
      if (wanted.current && video.videoWidth && performance.now() >= quietUntil) {
        wait = 10
        if (video.paused) video.play().catch(() => {})
        const kind = looks[count++ % looks.length]
        const reading = await readers[index].read(frameOf(context, video, video.videoWidth, video.videoHeight, kind), !!kind.inverted)
        if (over) return
        const now = performance.now()
        const seconds = (now - began) / 1000
        // Refreshed once scanning drags on, so a screenshot says what the camera is doing.
        if (seconds > 8)
          setDetails(`${(track.current?.label || 'camera').slice(0, 24)} · ${video.videoWidth}×${video.videoHeight} · ${(count / seconds).toFixed(1)}/s · v${__BUILD__}`)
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

    const camera = (which: MediaTrackConstraints) =>
      navigator.mediaDevices.getUserMedia({ video: { ...which, width: { ideal: 1920 }, height: { ideal: 1080 } } })

    openBackCamera(camera)
      .then(async (opened) => {
        stream = opened
        if (over) return release()
        track.current = stream.getVideoTracks()[0]
        // Not every phone offers these; the ones that do keep small print sharp.
        tune({ focusMode: 'continuous' })
        // Zoomed in, the packet can be held far enough away for the lens to focus.
        const can = track.current?.getCapabilities?.() as Abilities | undefined
        if (can?.torch) setTorch(false)
        const range = can?.zoom
        if (range && range.max >= 2) {
          tune({ zoom: 2 })
          setZoom(2)
        }
        video.srcObject = stream
        await video.play()
        began = performance.now()
        setDetails(`${(track.current?.label || 'camera').slice(0, 24)} · ${video.videoWidth}×${video.videoHeight} · v${__BUILD__}`)
        await Promise.all(ready)
        if (!over) readers.forEach((_, i) => look(i))
      })
      .catch((e: Error) => {
        if (over) return
        release()
        setError(
          e.name === 'NotAllowedError'
            ? `Camera permission was refused. ${TYPE_INSTEAD}`
            : e.name === 'NotFoundError'
              ? `No camera found. ${TYPE_INSTEAD}`
              : e.message === 'back camera'
                ? `The back camera could not be opened. Close other apps using the camera, or take a photo instead.`
                : `The camera could not start. ${TYPE_INSTEAD}`,
        )
      })

    return () => {
      over = true
      timers.forEach(clearTimeout)
      readers.forEach((r) => r.close())
      release()
      video.remove()
    }
  }, [])

  return (
    <div className="camera" ref={box}>
      {zoom > 0 && !error && (
        <button
          className="camera-zoom"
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
      {torch !== undefined && !error && (
        <button
          className={torch ? 'camera-torch on' : 'camera-torch'}
          onClick={() => {
            tune({ torch: !torch })
            setTorch(!torch)
          }}
          aria-pressed={torch}
        >
          Light
        </button>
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
