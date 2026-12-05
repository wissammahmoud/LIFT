import { useEffect, useRef, useState } from 'react'
import type { Reading } from './barcode.worker'

const TYPE_INSTEAD = 'Type the number under the bars instead.'

/** Live camera picture that reports product barcodes while `reading` is true. */
export default function BarcodeScanner({ reading, onCode }: { reading: boolean; onCode: (code: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const report = useRef(onCode)
  report.current = onCode
  const wanted = useRef(reading)
  wanted.current = reading
  const [error, setError] = useState('')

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

    const reader = new Worker(new URL('./barcode.worker.ts', import.meta.url), { type: 'module' })
    const read = (frame: ImageData) =>
      new Promise<Reading>((resolve) => {
        reader.onmessage = (e: MessageEvent<Reading>) => resolve(e.data)
        reader.onerror = () => resolve({ failed: true })
        reader.postMessage(frame, [frame.data.buffer])
      })

    let stream: MediaStream | undefined
    let timer = 0
    let over = false
    let seen = ''
    const release = () => stream?.getTracks().forEach((t) => t.stop())

    // The reader searches across and down, which misses a barcode held diagonally, so every
    // other look turns the middle of the picture by 45 degrees.
    let looks = 0
    const picture = () => {
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight))
      const width = Math.round(video.videoWidth * scale)
      const height = Math.round(video.videoHeight * scale)
      const turned = looks++ % 2 === 1
      // Changing the canvas size also clears any earlier turn.
      canvas.width = turned ? Math.min(width, height) : width
      canvas.height = turned ? canvas.width : height
      context.translate(canvas.width / 2, canvas.height / 2)
      if (turned) context.rotate(Math.PI / 4)
      context.drawImage(video, -width / 2, -height / 2, width, height)
      return context.getImageData(0, 0, canvas.width, canvas.height)
    }

    const look = async () => {
      let wait = 60
      if (wanted.current && video.videoWidth) {
        const reading = await read(picture())
        if ('failed' in reading) {
          if (!over) setError(`The barcode reader could not load. ${TYPE_INSTEAD}`)
          return release()
        }
        const { code } = reading
        if (!over && wanted.current && code) {
          // Short codes are easier to misread, so they must be seen twice.
          if (code.length > 8 || code === seen) {
            seen = ''
            wait = 800
            navigator.vibrate?.(60)
            report.current(code)
          } else seen = code
        }
      }
      if (!over) timer = window.setTimeout(look, wait)
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then(async (opened) => {
        stream = opened
        if (over) return release()
        // Not every phone offers this; the ones that do keep small print sharp.
        opened
          .getVideoTracks()[0]
          ?.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] })
          .catch(() => {})
        video.srcObject = opened
        await video.play()
        if (!over) look()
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
      clearTimeout(timer)
      reader.terminate()
      release()
      video.remove()
    }
  }, [])

  return (
    <div className="camera" ref={box}>
      {error && (
        <p className="camera-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
