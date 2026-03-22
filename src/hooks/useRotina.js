import { useState, useEffect } from 'react'
import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, onSnapshot, Timestamp } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { db, auth } from '../firebase'

export function useRotina() {
  const [tarefas, setTarefas]   = useState([])
  const [historico, setHistorico] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    let unsubT = null, unsubH = null
    const unsubAuth = onAuthStateChanged(auth, user => {
      if (unsubT) { unsubT(); unsubT = null }
      if (unsubH) { unsubH(); unsubH = null }
      if (!user) { setTarefas([]); setHistorico([]); setLoading(false); return }

      // Tarefas da rotina (definidas pelo usuário)
      const qT = query(collection(db, 'rotina_tarefas'), where('uid', '==', user.uid))
      unsubT = onSnapshot(qT, snap => {
        setTarefas(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      })

      // Histórico de check-ins diários
      const qH = query(collection(db, 'rotina_historico'), where('uid', '==', user.uid))
      unsubH = onSnapshot(qH, snap => {
        setHistorico(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      })
    })
    return () => { unsubAuth(); if (unsubT) unsubT(); if (unsubH) unsubH() }
  }, [])

  async function addTarefa(data) {
    const user = auth.currentUser
    if (!user) return
    await addDoc(collection(db, 'rotina_tarefas'), { ...data, uid: user.uid })
  }

  async function deleteTarefa(id) {
    await deleteDoc(doc(db, 'rotina_tarefas', id))
  }

  // Marca o dia como feito ou não feito
  async function checkIn(dia, feito, observacao) {
    const user = auth.currentUser
    if (!user) return
    // Verifica se já existe check-in para este dia
    const existing = historico.find(h => h.dia === dia)
    if (existing) {
      await updateDoc(doc(db, 'rotina_historico', existing.id), { feito, observacao: observacao||'' })
    } else {
      await addDoc(collection(db, 'rotina_historico'), {
        uid: user.uid, dia, feito, observacao: observacao||'',
        createdAt: Timestamp.now()
      })
    }
  }

  return { tarefas, historico, loading, addTarefa, deleteTarefa, checkIn }
}
