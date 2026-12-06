import { useEffect, useRef, useState } from 'react'
import { createReader, frameOf } from '../lib/barcodeReader'

const TYPE_INSTEAD = 'Type the number under the bars instead.'

type Abilities = { zoom?: { min: number; max: number }; torch?: boolean }

const MANY_LENSES = /back (triple|dual wide|dual) camera/i
const BACK = /back|rear|environment/i
const SMALL_LENS = /ultra|telephoto/i

/**
 * Makes sure the camera is one on the back. iPhones with several back lenses offer them as one
 * camera that changes lens by itself when something is close, which keeps small barcodes sharp.
 */
async function backCamera(current: MediaStream, open: (which: MediaTrackConstraints) => Promise<MediaStream>) {
  try {
    const track = current.getVideoTracks()[0]
    const facing = track?.getSettings().facingMode === 'user' || /front|user/i.test(track?.label ?? '')
    const backs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput' && BACK.test(d.label))
    const found = backs.find((d) => MANY_LENSES.test(d.label)) ?? (facing ? (backs.find((d) => !SMALL_LENS.test(d.label)) ?? backs[0]) : undefined)
    if (!found || track?.getSettings().deviceId === found.deviceId) return null
    return await open({ deviceId: { exact: found.deviceId } })
  } catch {
    return null
  }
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
        // Shown only when scanning drags on, so a screenshot says what the camera is doing.
        if (seconds > 8)
          setDetails(`${video.videoWidth}×${video.videoHeight} · ${(track.current?.label || 'camera').slice(0, 28)} · ${(count / seconds).toFixed(1)} looks/s`)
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

    // The back camera is required; only a device without one (a computer) falls back to any camera.
    camera({ facingMode: { exact: 'environment' } })
      .catch(() => camera({ facingMode: { ideal: 'environment' } }))
      .then(async (first) => {
        stream = first
        if (over) return release()
        const better = await backCamera(first, camera)
        if (better) {
          release()
          stream = better
        }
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
