/** Talks to the background barcode reader, for the live camera and for single photos. */
import type { Reading, Request } from '../components/barcode.worker'

export function createReader() {
  const worker = new Worker(new URL('../components/barcode.worker.ts', import.meta.url), { type: 'module' })
  return {
    read: (frame: ImageData, inverted = true) =>
      new Promise<Reading>((resolve) => {
        worker.onmessage = (e: MessageEvent<Reading>) => resolve(e.data)
        worker.onerror = () => resolve({ failed: true })
        worker.postMessage({ frame, inverted } satisfies Request, [frame.data.buffer])
      }),
    close: () => worker.terminate(),
  }
}

/**
 * Draws the picture shrunk so its longer side is at most `longest`. `middle` keeps only that
 * share of the centre, and `turn` rotates it.
 */
export function frameOf(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  width: number,
  height: number,
  { longest, middle, turn = 0 }: { longest: number; middle?: number; turn?: number },
): ImageData {
  const cut = middle ? Math.min(width, height) * middle : 0
  const scale = Math.min(1, longest / (cut || Math.max(width, height)))
  const canvas = context.canvas
  // Changing the canvas size also clears any earlier turn.
  canvas.width = Math.round((cut || width) * scale)
  canvas.height = Math.round((cut || height) * scale)
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate(turn)
  context.drawImage(source, (-width * scale) / 2, (-height * scale) / 2, width * scale, height * scale)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

const PHOTO_LOOKS = [
  { longest: 1600 },
  { longest: 1600, middle: 0.6 },
  { longest: 1600, middle: 0.9, turn: Math.PI / 4 },
  { longest: 800 },
]

/** Returns the barcode in a photo, or '' when none can be read. */
export async function readPhoto(file: Blob): Promise<string> {
  const picture = await createImageBitmap(file)
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  const reader = createReader()
  try {
    for (const look of PHOTO_LOOKS) {
      const reading = await reader.read(frameOf(context, picture, picture.width, picture.height, look))
      if ('failed' in reading) throw new Error('reader')
      if (reading.code) return reading.code
    }
    return ''
  } finally {
    reader.close()
    picture.close()
  }
}
