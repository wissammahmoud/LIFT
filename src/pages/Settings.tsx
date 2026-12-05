import { useRef, useState, type ChangeEvent } from 'react'
import { Card, Confirm, Header, Segmented } from '../components/ui'
import { setTheme, useTheme } from '../lib/theme'
import { hashPassword, MIN_PASSWORD, uid } from '../lib/auth'
import { isoDate } from '../lib/dates'
import { bodyCsv, download, historyCsv, parseBackup } from '../lib/export'
import { useProfile, useStore, useUser, type Data } from '../lib/store'

export default function Settings() {
  const user = useUser()
  const profile = useProfile()
  const theme = useTheme()
  const update = useStore((s) => s.updateProfile)
  const restore = useStore((s) => s.restore)
  const signOut = useStore((s) => s.signOut)
  const [oldPass, setOld] = useState('')
  const [newPass, setNew] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<Data | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const data = (): Data => {
    const { profiles, workouts, active, body, notes, custom } = useStore.getState()
    return { profiles, workouts, active, body, notes, custom }
  }

  const changePassword = () => {
    if (!profile.pass || hashPassword(oldPass, profile.pass.salt) !== profile.pass.hash) return setMessage('Current password is wrong.')
    if (newPass.length < MIN_PASSWORD) return setMessage(`Use at least ${MIN_PASSWORD} characters.`)
    const salt = uid()
    update(user, { pass: { salt, hash: hashPassword(newPass, salt) } })
    setOld('')
    setNew('')
    setMessage('Password changed.')
  }

  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    try {
      setPending(parseBackup(await chosen.text()))
      setMessage('')
    } catch {
      setMessage('That file is not a backup of this app.')
    }
  }

  return (
    <>
      <Header title="Settings" sub={profile.name} back />
      <Card>
        <h2>Appearance</h2>
        <Segmented
          value={theme}
          onChange={(t) => setTheme(t)}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </Card>

      <Card delay={0.05}>
        <h2>Your data</h2>
        <p className="muted small">History lives on this device for now. Save a backup now and then.</p>
        <button className="btn soft wide" onClick={() => download(`lift-workouts-${isoDate()}.csv`, historyCsv(data(), user), 'text/csv')}>
          Export workouts (CSV)
        </button>
        <button className="btn soft wide" onClick={() => download(`lift-body-${isoDate()}.csv`, bodyCsv(data(), user), 'text/csv')}>
          Export body log (CSV)
        </button>
        <button className="btn soft wide" onClick={() => download(`lift-backup-${isoDate()}.json`, JSON.stringify(data()), 'application/json')}>
          Download full backup (both users)
        </button>
        <button className="btn ghost wide" onClick={() => file.current?.click()}>
          Restore from backup
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={choose} />
      </Card>

      <Card delay={0.1}>
        <h2>Change password</h2>
        <input className="text" type="password" placeholder="Current password" aria-label="Current password" autoComplete="current-password" value={oldPass} onChange={(e) => setOld(e.target.value)} />
        <input className="text" type="password" placeholder="New password" aria-label="New password" autoComplete="new-password" value={newPass} onChange={(e) => setNew(e.target.value)} />
        <button className="btn soft wide" onClick={changePassword} disabled={!oldPass || !newPass}>
          Change password
        </button>
        <p className="error" role="status">
          {message}
        </p>
      </Card>

      <button className="btn ghost wide danger" onClick={signOut}>
        Sign out
      </button>
      <p className="muted small center">Muscle figure shapes: react-native-body-highlighter, MIT licence, © 2022 ELABBASSI Hicham.</p>
      <p className="muted small center">
        Food data:{' '}
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
          <u>Open Food Facts</u>
        </a>
        , Open Database License; photos CC BY-SA. Barcode reading: ZXing-C++ (Apache-2.0) and zxing-wasm (MIT).
      </p>

      <Confirm
        open={!!pending}
        title="Replace all data?"
        text="Everything on this device, for both users, will be replaced by the backup. This cannot be undone."
        action="Replace with backup"
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return
          // Keep a copy of what is being replaced.
          download(`lift-before-restore-${isoDate()}.json`, JSON.stringify(data()), 'application/json')
          restore(pending)
          setMessage('Backup restored.')
        }}
      />
    </>
  )
}
