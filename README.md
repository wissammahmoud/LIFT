# Lift: workout and weight tracker

Phone-first tracker for Wissam and Joudi. Requirements: [BRD, FR and NFR](https://claude.ai/artifact/8S3D2VenxqvTqNTxGxswD2).

## Run it

```powershell
npm run dev
```

Open http://localhost:5173. To try it on a phone on the same Wi-Fi, use `npm run phone` and visit the "Network" address it prints. Anything logged that way stays with that address; use a backup to move it.

Sign in with the username `wissam` or `joudi`. There is no preset password: the first sign-in on a device asks you to choose one (6+ characters).

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Checks the calculations |
| `npm run build` | Type-checks and builds the site into `dist/` |
| `npm run preview` | Serves the built site, including offline support |

## Where things are

| File | Contents |
| --- | --- |
| `src/data/program.ts` | Wissam's 5-day program and starting weights; add Joudi's program here |
| `src/data/exercises.ts` | Exercises, muscles worked, form tips, body weight shares |
| `src/lib/calc.ts` | Volume, records, pre-fill, progression rules |
| `src/lib/compare.ts` | Elephants, trucks and delivery drivers |
| `src/lib/store.ts` | Saved data (on the device for now) |
| `src/pages/Food.tsx` | Food log (beta): barcode scanning, search, macros |
| `src/lib/food.ts` | Open Food Facts lookups and macro calculations |
| `src/lib/foodStore.ts` | Food log, saved foods, targets (stored apart from workouts) |

## Current limits

- Data lives in the browser it was logged in. Two phones do not sync until the online database is added. Use Settings → Download full backup.
- The local password only locks a profile on the device; it is not real account security.
- Installing to the home screen with offline support needs the site served over https (after deployment).
- Exercise photos are not added yet; each exercise shows the muscles it works.
- Food (beta) is not part of backups or exports yet. The camera needs https (or localhost), so it does not work through `npm run phone`.

## Credits

- Muscle figure shapes: [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter), MIT, © 2022 ELABBASSI Hicham.
- Fonts: Outfit and Anton, SIL Open Font License.
- Food data: [Open Food Facts](https://world.openfoodfacts.org), Open Database License; product photos CC BY-SA.
- Barcode reading: [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) (MIT), built from [ZXing-C++](https://github.com/zxing-cpp/zxing-cpp) (Apache-2.0).
