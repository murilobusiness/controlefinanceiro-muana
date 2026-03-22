import { useState, useEffect } from 'react'
import {
  collection, addDoc, updateDoc, deleteDoc,
  doc, query, where, onSnapshot, Timestamp
} from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { db, auth } from '../firebase'

export function useTransactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsubSnapshot = null

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubSnapshot) { unsubSnapshot(); unsubSnapshot = null }
      if (!user) { setTransactions([]); setLoading(false); return }

      // Sem orderBy para não precisar de índice composto no Firestore
      // Ordenação feita no cliente abaixo
      const q = query(
        collection(db, 'transactions'),
        where('uid', '==', user.uid)
      )

      unsubSnapshot = onSnapshot(
        q,
        (snap) => {
          const data = snap.docs.map(d => ({
            id: d.id,
            ...d.data(),
            date: d.data().date?.toDate
              ? d.data().date.toDate()
              : new Date(d.data().date)
          }))
          // Ordenar por data decrescente no cliente
          data.sort((a, b) => b.date - a.date)
          setTransactions(data)
          setLoading(false)
        },
        (err) => {
          console.error('Firestore snapshot error:', err)
          setLoading(false)
        }
      )
    })

    return () => {
      unsubAuth()
      if (unsubSnapshot) unsubSnapshot()
    }
  }, [])

  async function addTransaction(data) {
    const user = auth.currentUser
    if (!user) throw new Error('Usuário não autenticado')
    const docRef = await addDoc(collection(db, 'transactions'), {
      ...data,
      uid: user.uid,
      date: Timestamp.fromDate(new Date(data.date)),
      createdAt: Timestamp.now()
    })
    return docRef
  }

  async function editTransaction(id, data) {
    const ref = doc(db, 'transactions', id)
    await updateDoc(ref, {
      ...data,
      date: Timestamp.fromDate(new Date(data.date))
    })
  }

  async function deleteTransaction(id) {
    await deleteDoc(doc(db, 'transactions', id))
  }

  return { transactions, loading, addTransaction, editTransaction, deleteTransaction }
}
