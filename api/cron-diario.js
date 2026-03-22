// api/cron-diario.js — Cron job diário (configurado no vercel.json)
// Busca todos os usuários com lembretes ativos e envia os e-mails

import { initializeApp, getApps } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

// Inicializa Firebase Admin
if (!getApps().length) {
  initializeApp({
    credential: {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }
  })
}

export default async function handler(req, res) {
  // Verifica autorização do cron (Vercel envia header especial)
  const authHeader = req.headers.authorization
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const db = getFirestore()
  
  try {
    // Busca usuários com e-mail ativo
    const snap = await db.collection('lembretes').where('ativo', '==', true).get()
    const users = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    
    const results = []
    for (const user of users) {
      try {
        const resp = await fetch(`${process.env.VERCEL_URL}/api/email-diario`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(user)
        })
        const data = await resp.json()
        results.push({ userId: user.id, ok: data.ok, error: data.error })
      } catch(e) {
        results.push({ userId: user.id, ok: false, error: e.message })
      }
    }

    return res.status(200).json({ enviados: results.length, results })
  } catch(e) {
    return res.status(500).json({ error: e.message })
  }
}
