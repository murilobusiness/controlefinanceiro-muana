import { useState, useEffect } from 'react'
import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, onSnapshot, Timestamp } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { db, auth } from '../firebase'

export function useGoals() {
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsubSnap = null
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubSnap) { unsubSnap(); unsubSnap = null }
      if (!user) { setGoals([]); setLoading(false); return }
      const q = query(collection(db, 'goals'), where('uid', '==', user.uid))
      unsubSnap = onSnapshot(q, snap => {
        setGoals(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      })
    })
    return () => { unsubAuth(); if (unsubSnap) unsubSnap() }
  }, [])

  async function addGoal(data) {
    const user = auth.currentUser
    if (!user) return
    await addDoc(collection(db, 'goals'), { ...data, uid: user.uid, createdAt: Timestamp.now() })
  }

  async function updateGoal(id, data) {
    await updateDoc(doc(db, 'goals', id), data)
  }

  async function deleteGoal(id) {
    await deleteDoc(doc(db, 'goals', id))
  }

  return { goals, loading, addGoal, updateGoal, deleteGoal }
}
