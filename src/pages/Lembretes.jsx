import React, { useState, useEffect, useMemo } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { useGoals } from '../hooks/useGoals'
import { calcNivelGlobal, ATRIBUTOS } from '../utils/calcNivel'
import { auth, db } from '../firebase'
import { doc, setDoc, getDoc, onSnapshot } from 'firebase/firestore'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const PATAMARES_CORES = ['#868686','#0070af','#1d8306','#81bf65','#d4a000','#ff6200','#c60d45','#820ad1','#e05500','#d4a000']

export default function Lembretes() {
  const { transactions } = useTransactions()
  const { goals }        = useGoals()
  const user             = auth.currentUser

  const { nivel, patamarIdx, patamarNome, missoes } =
    useMemo(() => calcNivelGlobal(transactions, goals), [transactions, goals])

  const pendencias = missoes.filter(m => m.p === patamarIdx && !m.feito)
  const cor        = PATAMARES_CORES[patamarIdx]

  // Config do lembrete salva no Firestore
  const [config, setConfig]     = useState(null)
  const [saving, setSaving]     = useState(false)
  const [testando, setTestando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [loading, setLoading]   = useState(true)

  // Form
  const [email, setEmail]       = useState(user?.email || '')
  const [ativo, setAtivo]       = useState(false)
  const [horario, setHorario]   = useState('08:00')
  const [diasSemana, setDiasSemana] = useState(['seg','ter','qua','qui','sex','sab','dom'])

  const DIAS = [
    { id:'dom', label:'Dom' }, { id:'seg', label:'Seg' }, { id:'ter', label:'Ter' },
    { id:'qua', label:'Qua' }, { id:'qui', label:'Qui' }, { id:'sex', label:'Sex' },
    { id:'sab', label:'Sáb' },
  ]

  useEffect(() => {
    if (!user) return
    const ref = doc(db, 'lembretes', user.uid)
    const unsub = onSnapshot(ref, snap => {
      if (snap.exists()) {
        const d = snap.data()
        setConfig(d)
        setEmail(d.email || user.email || '')
        setAtivo(d.ativo || false)
        setHorario(d.horario || '08:00')
        setDiasSemana(d.diasSemana || ['seg','ter','qua','qui','sex','sab','dom'])
      } else {
        setEmail(user.email || '')
      }
      setLoading(false)
    })
    return () => unsub()
  }, [user])

  async function salvar() {
    if (!user || !email) return
    setSaving(true)
    setResultado(null)
    const receitas = transactions.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    const despesas = transactions.filter(t=>t.type==='Despesa').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    const invest   = transactions.filter(t=>t.type==='Investimento').reduce((s,t)=>s+(parseFloat(t.value)||0),0)

    const data = {
      uid: user.uid,
      email,
      nome: user.displayName?.split(' ')[0] || 'Usuário',
      ativo,
      horario,
      diasSemana,
      nivel,
      patamarNome,
      patamarIdx,
      pendencias: pendencias.slice(0, 5).map(p => ({ desc: p.desc, tipo: p.tipo })),
      receitas: Math.round(receitas),
      despesas: Math.round(despesas),
      invest:   Math.round(invest),
      streak: 0,
      updatedAt: new Date().toISOString(),
    }
    await setDoc(doc(db, 'lembretes', user.uid), data)
    setSaving(false)
    setResultado({ ok: true, msg: 'Configuração salva!' })
    setTimeout(() => setResultado(null), 3000)
  }

  async function testarAgora() {
    if (!email) return
    setTestando(true)
    setResultado(null)
    try {
      const receitas = transactions.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      const despesas = transactions.filter(t=>t.type==='Despesa').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      const invest   = transactions.filter(t=>t.type==='Investimento').reduce((s,t)=>s+(parseFloat(t.value)||0),0)

      const res = await fetch('/api/email-diario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          nome: user?.displayName?.split(' ')[0] || 'Usuário',
          nivel,
          patamarNome,
          patamarIdx,
          pendencias: pendencias.slice(0, 5).map(p => ({ desc: p.desc, tipo: p.tipo })),
          receitas: Math.round(receitas),
          despesas: Math.round(despesas),
          invest:   Math.round(invest),
          streak: 0,
        })
      })
      const data = await res.json()
      if (data.ok) {
        setResultado({ ok: true, msg: `E-mail enviado para ${email}! Verifique sua caixa de entrada.` })
      } else {
        setResultado({ ok: false, msg: data.error || 'Erro ao enviar. Verifique as configurações do servidor.' })
      }
    } catch(e) {
      setResultado({ ok: false, msg: 'Erro de conexão. Verifique se a API está configurada.' })
    }
    setTestando(false)
  }

  function toggleDia(dia) {
    setDiasSemana(prev =>
      prev.includes(dia) ? prev.filter(d => d !== dia) : [...prev, dia]
    )
  }

  if (loading) return <div className="page" style={{ color:'#fff' }}>Carregando...</div>

  return (
    <div className="page" style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ color: '#fff', fontWeight: 900, fontSize: 26, marginBottom: 4 }}>Lembretes & E-mails</h1>
        <div style={{ fontSize: 13, color: '#868686' }}>Receba motivação diária personalizada para manter o foco nos seus objetivos</div>
      </div>

      {/* Status do nível */}
      <div style={{ borderRadius: 14, border: `1.5px solid ${cor}40`, background: '#0d0d0d', padding: '14px 18px', marginBottom: 20, display: 'flex', gap: 14, alignItems: 'center' }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', border: `2.5px solid ${cor}`, background: `${cor}15`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: cor, lineHeight: 1 }}>{nivel}</div>
          <div style={{ fontSize: 8, color: '#555' }}>/100</div>
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{patamarNome}</div>
          <div style={{ fontSize: 11, color: '#555' }}>{pendencias.length} pendência{pendencias.length !== 1 ? 's' : ''} no patamar · e-mails personalizados para cada uma</div>
        </div>
      </div>

      {/* Configuração */}
      <div className="panel" style={{ padding: '22px 24px', marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 16 }}>CONFIGURAR LEMBRETES</div>

        {/* Ativar/desativar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderRadius: 12, background: ativo ? '#e8f5e2' : '#f8f8f8', border: `1.5px solid ${ativo ? '#c8e8c0' : '#e0e0e0'}`, marginBottom: 16, cursor: 'pointer' }}
          onClick={() => setAtivo(p => !p)}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#111' }}>E-mails diários</div>
            <div style={{ fontSize: 12, color: '#868686', marginTop: 2 }}>Receba motivação e dicas personalizadas todo dia</div>
          </div>
          {/* Toggle */}
          <div style={{ width: 44, height: 24, borderRadius: 99, background: ativo ? '#1d8306' : '#ddd', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
            <div style={{ position: 'absolute', top: 3, left: ativo ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }}/>
          </div>
        </div>

        {/* E-mail */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 6 }}>E-MAIL DE DESTINO</div>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="seu@email.com"
            className="input-field"
            style={{ width: '100%', fontSize: 14, boxSizing: 'border-box' }}
          />
        </div>

        {/* Horário */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 6 }}>HORÁRIO DE ENVIO</div>
          <input type="time" value={horario} onChange={e => setHorario(e.target.value)}
            style={{ padding: '10px 14px', border: '1.5px solid #e0e0e0', borderRadius: 10, fontSize: 14, fontFamily: 'inherit', outline: 'none', colorScheme: 'light' }}
          />
          <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>Horário de Brasília</div>
        </div>

        {/* Dias da semana */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 8 }}>DIAS DA SEMANA</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {DIAS.map(d => (
              <button key={d.id} onClick={() => toggleDia(d.id)}
                style={{ padding: '7px 12px', borderRadius: 8, border: `1.5px solid ${diasSemana.includes(d.id) ? '#1d8306' : '#e0e0e0'}`,
                  background: diasSemana.includes(d.id) ? '#e8f5e2' : '#fff',
                  color: diasSemana.includes(d.id) ? '#1d8306' : '#555',
                  fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}>
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Botões */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={salvar} disabled={saving || !email}
            style={{ flex: 1, padding: '12px', background: email ? '#1d8306' : '#e0e0e0', border: 'none', borderRadius: 12, color: email ? '#fff' : '#aaa', fontWeight: 700, fontSize: 14, cursor: email ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}>
            {saving ? 'Salvando...' : 'Salvar configuração'}
          </button>
          <button onClick={testarAgora} disabled={testando || !email}
            style={{ padding: '12px 18px', background: '#f0f0f0', border: '1.5px solid #e0e0e0', borderRadius: 12, color: '#555', fontWeight: 700, fontSize: 13, cursor: email ? 'pointer' : 'not-allowed', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
            {testando ? 'Enviando...' : '✉ Testar agora'}
          </button>
        </div>

        {/* Resultado */}
        {resultado && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: resultado.ok ? '#e8f5e2' : '#fff5f5', border: `1px solid ${resultado.ok ? '#c8e8c0' : '#ffc8c8'}`, fontSize: 13, fontWeight: 600, color: resultado.ok ? '#1d8306' : '#ff0000' }}>
            {resultado.ok ? '✓ ' : '✗ '}{resultado.msg}
          </div>
        )}
      </div>

      {/* Preview do e-mail */}
      <div className="panel" style={{ padding: '18px 22px', marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 14 }}>O QUE SERÁ ENVIADO</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { icon: '🎯', titulo: 'Mensagem motivacional personalizada', desc: 'Baseada no seu nível atual e patamar de ' + patamarNome },
            { icon: '💡', titulo: 'Dica do dia com IA', desc: 'Uma ação específica para avançar hoje no seu objetivo' },
            { icon: '📋', titulo: 'Suas pendências do patamar', desc: `${pendencias.length} missão${pendencias.length !== 1?'ões':''} pendente${pendencias.length !== 1?'s':''} listada${pendencias.length !== 1?'s':''}` },
            { icon: '🔗', titulo: 'Link direto para a plataforma', desc: 'Botão de call-to-action para entrar e agir' },
          ].map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#111' }}>{item.titulo}</div>
                <div style={{ fontSize: 12, color: '#868686', marginTop: 1 }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Configuração do servidor */}
      <div className="panel" style={{ padding: '18px 22px', borderTop: '3px solid #b07d00' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#b07d00', letterSpacing: 1, marginBottom: 12 }}>CONFIGURAÇÃO DO SERVIDOR (uma vez)</div>
        <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7, marginBottom: 14 }}>
          Para os e-mails funcionarem, você precisa configurar as variáveis de ambiente no painel da Vercel:
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { key: 'ANTHROPIC_API_KEY', desc: 'Sua chave da API do Claude (anthropic.com)', link: 'https://console.anthropic.com' },
            { key: 'RESEND_API_KEY', desc: 'Chave da API de e-mail Resend (grátis até 3.000/mês)', link: 'https://resend.com' },
            { key: 'CRON_SECRET', desc: 'Uma senha qualquer para proteger o cron (ex: meu-segredo-123)', link: null },
          ].map(v => (
            <div key={v.key} style={{ padding: '10px 14px', background: '#f8f8f8', borderRadius: 10, border: '1px solid #f0f0f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <code style={{ fontSize: 12, fontWeight: 700, color: '#820ad1', background: '#f3e8ff', padding: '2px 8px', borderRadius: 4 }}>{v.key}</code>
                  <div style={{ fontSize: 11, color: '#868686', marginTop: 4 }}>{v.desc}</div>
                </div>
                {v.link && (
                  <a href={v.link} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: 11, color: '#1d8306', fontWeight: 700, textDecoration: 'none' }}>
                    Obter →
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 12, fontSize: 12, color: '#868686', lineHeight: 1.6, padding: '10px 14px', background: '#f8f8f8', borderRadius: 8 }}>
          <strong>Como configurar:</strong> Acesse o painel da Vercel → seu projeto → Settings → Environment Variables → adicione as 3 chaves acima → Redeploy.
        </div>
      </div>
    </div>
  )
}
