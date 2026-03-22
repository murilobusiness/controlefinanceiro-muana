import { useState, useEffect } from 'react'
import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, onSnapshot, Timestamp, orderBy } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { db, auth } from '../firebase'

export function usePonto() {
  const [registros, setRegistros] = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    let unsubSnap = null
    const unsubAuth = onAuthStateChanged(auth, user => {
      if (unsubSnap) { unsubSnap(); unsubSnap = null }
      if (!user) { setRegistros([]); setLoading(false); return }
      const q = query(collection(db, 'ponto'), where('uid', '==', user.uid))
      unsubSnap = onSnapshot(q, snap => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        data.sort((a, b) => {
          const da = a.entrada?.toDate ? a.entrada.toDate() : new Date(a.entrada)
          const db2 = b.entrada?.toDate ? b.entrada.toDate() : new Date(b.entrada)
          return db2 - da
        })
        setRegistros(data)
        setLoading(false)
      })
    })
    return () => { unsubAuth(); if (unsubSnap) unsubSnap() }
  }, [])

  async function baterEntrada(descricao) {
    const user = auth.currentUser
    if (!user) return
    const now = Timestamp.now()
    return await addDoc(collection(db, 'ponto'), {
      uid: user.uid,
      entrada: now,
      saida: null,
      descricao: descricao || '',
      data: new Date().toISOString().split('T')[0],
    })
  }

  async function baterSaida(id, descricao) {
    await updateDoc(doc(db, 'ponto', id), {
      saida: Timestamp.now(),
      descricao: descricao || '',
    })
  }

  async function deleteRegistro(id) {
    await deleteDoc(doc(db, 'ponto', id))
  }

  async function editRegistro(id, data) {
    await updateDoc(doc(db, 'ponto', id), data)
  }

  return { registros, loading, baterEntrada, baterSaida, deleteRegistro, editRegistro }
}
