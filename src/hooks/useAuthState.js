import { useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'

export function useAuthState(auth) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
    return unsub
  }, [auth])

  return { user, loading }
}
