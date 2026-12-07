import { useEffect, useState } from 'react'
import { readSession, type Session } from './session'

export function useSession() {
  const [session, setSession] = useState<Session | null>(() => readSession())

  useEffect(() => {
    const sync = () => setSession(readSession())
    window.addEventListener('attendify-session', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('attendify-session', sync)
      window.removeEventListener('storage', sync)
    }
  }, [setSession])

  return session
}
