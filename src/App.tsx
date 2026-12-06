import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from './lib/store'
import Logo from './components/Logo'
import FoodLayers from './components/FoodLayers'
import NavBar from './components/NavBar'
import RestTimer from './components/RestTimer'
import Login from './pages/Login'
import Home from './pages/Home'
import Workouts from './pages/Workouts'
import Session from './pages/Session'
import Finish from './pages/Finish'
import Progress from './pages/Progress'
import ExerciseDetail from './pages/ExerciseDetail'
import History from './pages/History'
import WorkoutDetail from './pages/WorkoutDetail'
import Body from './pages/Body'
import Food from './pages/Food'
import Partner from './pages/Partner'
import Settings from './pages/Settings'

function useHydrated() {
  const [ready, setReady] = useState(useStore.persist.hasHydrated())
  useEffect(() => {
    const off = useStore.persist.onFinishHydration(() => setReady(true))
    if (useStore.persist.hasHydrated()) setReady(true)
    return off
  }, [])
  return ready
}

export default function App() {
  const ready = useHydrated()
  const user = useStore((s) => s.currentUser)
  const location = useLocation()

  // Braces matter: newer browsers return a promise from scrollTo, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  if (!ready)
    return (
      <div className="splash">
        <Logo />
      </div>
    )
  if (!user) return <Login />

  return (
    <div className="app">
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          className="page"
          initial={{ opacity: 0, x: 28, scale: 0.985 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/workout" element={<Workouts />} />
            <Route path="/session" element={<Session />} />
            <Route path="/finish/:id" element={<Finish />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/exercise/:id" element={<ExerciseDetail />} />
            <Route path="/history" element={<History />} />
            <Route path="/history/:id" element={<WorkoutDetail />} />
            <Route path="/body" element={<Body />} />
            <Route path="/food" element={<Food />} />
            <Route path="/partner" element={<Partner />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <RestTimer />
      <NavBar />
      <FoodLayers />
    </div>
  )
}
