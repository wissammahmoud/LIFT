import { useEffect, useRef, useState } from 'react'
import { BarcodeFormat, BrowserMultiFormatOneDReader, type IScannerControls } from '@zxing/browser'
import { DecodeHintType } from '@zxing/library'

const TYPE_INSTEAD = 'Type the number under the bars instead.'

/** Camera view that reports the first product barcode it reads. */
export default function BarcodeScanner({ onCode }: { onCode: (code: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const report = useRef(onCode)
  report.current = onCode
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

    let stream: MediaStream | undefined
    let controls: IScannerControls | undefined
    let over = false
    const release = () => {
      controls?.stop()
      stream?.getTracks().forEach((t) => t.stop())
    }
    const reader = new BrowserMultiFormatOneDReader(
      new Map([
        [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]],
      ]),
      { delayBetweenScanAttempts: 120 },
    )

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } })
      .then(async (opened) => {
        stream = opened
        if (over) return release()
        controls = await reader.decodeFromStream(opened, video, (result) => {
          if (!result || over) return
          over = true
          release()
          navigator.vibrate?.(60)
          report.current(result.getText())
        })
        if (over) release()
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
      release()
      video.remove()
    }
  }, [])

  if (error)
    return (
      <p className="error" role="alert">
        {error}
      </p>
    )
  return (
    <div className="scanner" ref={box}>
      <i />
      <span>Hold the barcode on the line</span>
    </div>
  )
}
