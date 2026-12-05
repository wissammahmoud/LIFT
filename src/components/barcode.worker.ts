/** Reads barcodes off the main thread, so the camera screen stays smooth while it works. */
import { prepareZXingModule, readBarcodes, type ReaderOptions } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

// Served with the app rather than from a public CDN, so scanning also works offline.
prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } })

// The picture is searched across and down, so the barcode never has to be lined up.
const OPTIONS: ReaderOptions = {
  formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'],
  tryHarder: true,
  tryRotate: true,
  tryDownscale: true,
  maxNumberOfSymbols: 1,
}

export interface Request {
  frame: ImageData
  /** Also look for light bars on a dark background, which takes longer. */
  inverted: boolean
}

export type Reading = { code: string } | { failed: true }

self.onmessage = async (event: MessageEvent<Request>) => {
  let reading: Reading
  try {
    const [hit] = await readBarcodes(event.data.frame, { ...OPTIONS, tryInvert: event.data.inverted })
    reading = { code: hit?.isValid ? hit.text : '' }
  } catch {
    reading = { failed: true }
  }
  self.postMessage(reading)
}
