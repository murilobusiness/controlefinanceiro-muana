import React, { useState, useEffect } from 'react'
import { calcNivelGlobal } from '../utils/calcNivel'
import { useTransactions } from '../hooks/useTransactions'
import { useGoals } from '../hooks/useGoals'
import { useNavigate } from 'react-router-dom'
import { useRotina } from '../hooks/useRotina'
import { requestNotificationPermission } from '../utils/notifications'
import { auth } from '../firebase'
import { format } from 'date-fns'
import BankSelector from '../components/BankSelector'
import { ptBR } from 'date-fns/locale'

// Banks are managed dynamically via BankSelector
const TYPES = [
  { name: 'Receitas',     bg: '#1d8306', text: '#ffffff' },
  { name: 'Investimento', bg: '#1d8306', text: '#ffffff' },
  { name: 'Custo',        bg: '#FFD929', text: '#252525' },
  { name: 'Despesa',      bg: '#FF0000', text: '#ffffff' },
]


// ── Rotina embutida no Início ──
const CAT_CORES = {
  'Físico':     '#1d8306',
  'Mental':     '#820ad1',
  'Negócio':    '#b07d00',
  'Estudo':     '#0070af',
  'Financeiro': '#81bf65',
  'Saúde':      '#ff6200',
}

function RotinaInicio() {
  const hoje = new Date().toISOString().split('T')[0]
  const ontem = new Date(Date.now()-86400000).toISOString().split('T')[0]

  const [objetivo, setObjetivo]   = React.useState(() => localStorage.getItem('rotina_objetivo') || '')
  const [novoObj, setNovoObj]     = React.useState('')
  const [editando, setEditando]   = React.useState(false)
  const [aberto, setAberto]       = React.useState(true)
  const [tarefas, setTarefas]     = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('rotina_tarefas_ia') || '[]') } catch(e) { return [] }
  })
  const [gerando, setGerando]     = React.useState(false)
  const [erro, setErro]           = React.useState('')
  const [feitas, setFeitas]       = React.useState(() => {
    try { return JSON.parse(localStorage.getItem(`rotina_check_${hoje}`) || '[]') } catch(e) { return [] }
  })
  // Chat histórico
  const [chat, setChat]           = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('rotina_chat') || '[]') } catch(e) { return [] }
  })
  const [pergunta, setPergunta]   = React.useState('')
  const [respondendo, setRespondendo] = React.useState(false)
  const chatEndRef = React.useRef(null)
  const textareaRef = React.useRef(null)

  React.useEffect(() => {
    if (aberto && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chat, aberto])

  const ontemFeitas = React.useMemo(() => {
    try { return JSON.parse(localStorage.getItem(`rotina_check_${ontem}`) || '[]') } catch(e) { return [] }
  }, [])
  const deveCompensar = ontemFeitas.length > 0 && ontemFeitas.length < tarefas.length

  function toggle(id) {
    const next = feitas.includes(id) ? feitas.filter(x => x !== id) : [...feitas, id]
    setFeitas(next)
    localStorage.setItem(`rotina_check_${hoje}`, JSON.stringify(next))
  }

  async function callClaude(systemPrompt, userMsg) {
    const res = await fetch('/api/claude', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMsg }]
      })
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Erro na API')
    return data?.content?.[0]?.text || ''
  }

  async function gerarPlano(obj) {
    if (!obj.trim()) return
    setGerando(true)
    setErro('')
    try {
      const text = await callClaude(
        `Você é um coach de alta performance. Crie uma rotina diária personalizada.
Retorne APENAS JSON válido, sem markdown:
{"tarefas":[{"id":"t1","nome":"Nome curto (máx 5 palavras)","cat":"Físico|Mental|Negócio|Estudo|Financeiro|Saúde","tempo":"20min","dica":"Dica de 1 linha"}],"mensagem":"Frase motivacional curta"}
Regras: exatamente 7 tarefas, distribuídas entre categorias, adaptadas ao objetivo.`,
        `Meu objetivo: ${obj}`
      )
      const parsed = JSON.parse(text.replace(/\`\`\`json|\`\`\`/g, '').trim())
      if (!parsed.tarefas?.length) throw new Error('Resposta inválida')
      setTarefas(parsed.tarefas)
      localStorage.setItem('rotina_tarefas_ia', JSON.stringify(parsed.tarefas))
      localStorage.setItem('rotina_mensagem', parsed.mensagem || '')
      localStorage.setItem('rotina_objetivo', obj)
      setObjetivo(obj)
      setEditando(false)
      setFeitas([])
      localStorage.removeItem(`rotina_check_${hoje}`)
      // Adiciona ao chat
      const novosMsg = [
        { role: 'user', content: obj, ts: Date.now() },
        { role: 'ai', content: 'Plano criado! ' + (parsed.mensagem || '') + '\n\n' + parsed.tarefas.map((t,idx) => (idx+1) + '. ' + t.nome + ' (' + t.cat + ' · ' + t.tempo + ') — ' + t.dica).join('\n'), ts: Date.now()+1 }
      ]
      const novoChat = [...chat, ...novosMsg]
      setChat(novoChat)
      localStorage.setItem('rotina_chat', JSON.stringify(novoChat))
    } catch(e) {
      setErro('Erro ao conectar. Verifique se ANTHROPIC_API_KEY está configurada na Vercel.')
    }
    setGerando(false)
  }

  async function enviarPergunta() {
    const q = pergunta.trim()
    if (!q || respondendo) return
    setPergunta('')
    setRespondendo(true)

    const contexto = `Contexto do usuário:
- Objetivo: ${objetivo}
- Tarefas de hoje: ${tarefas.map(t => t.nome).join(', ')}
- Feitas hoje: ${feitas.length}/${tarefas.length}
- Data: ${new Date().toLocaleDateString('pt-BR')}`

    const msgUser = { role: 'user', content: q, ts: Date.now() }
    const chatAtual = [...chat, msgUser]
    setChat(chatAtual)

    try {
      const histForApi = chatAtual.slice(-10).map(m => ({
        role: m.role === 'ai' ? 'assistant' : 'user',
        content: m.content
      }))

      const res = await fetch('/api/claude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 600,
          system: `Você é um coach pessoal integrado a uma plataforma de controle financeiro e produtividade. Responda de forma direta, motivacional e prática. Máximo 4 parágrafos.

${contexto}`,
          messages: histForApi
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Erro')
      const resposta = data?.content?.[0]?.text || ''
      const msgAi = { role: 'ai', content: resposta, ts: Date.now() }
      const novoChat = [...chatAtual, msgAi]
      setChat(novoChat)
      localStorage.setItem('rotina_chat', JSON.stringify(novoChat))
    } catch(e) {
      const msgErr = { role: 'ai', content: 'Erro ao conectar com a IA. Verifique a configuração.', ts: Date.now(), erro: true }
      const novoChat = [...chatAtual, msgErr]
      setChat(novoChat)
      localStorage.setItem('rotina_chat', JSON.stringify(novoChat))
    }
    setRespondendo(false)
  }

  const total   = tarefas.length
  const done    = feitas.length
  const pct     = total > 0 ? Math.round((done/total)*100) : 0
  const allDone = total > 0 && done === total
  const mensagem = localStorage.getItem('rotina_mensagem') || ''
  const borderColor = allDone ? '#1d8306' : deveCompensar ? '#ff0000' : '#820ad1'

  return (
    <div className="panel" style={{ marginBottom: 0, borderTop: `3px solid ${borderColor}`, overflow: 'hidden' }}>
      {/* Header clicável para colapsar */}
      <div onClick={() => setAberto(p => !p)}
        style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', userSelect: 'none' }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#111' }}>Rotina Inteligente</div>
          <div style={{ fontSize: 11, color: '#868686', marginTop: 1 }}>
            {total > 0 ? `${done}/${total} tarefas · ${pct}%` : 'Defina seu objetivo para começar'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {total > 0 && (
            <span style={{ background: allDone?'#e8f5e2':'#f8f8f8', color: allDone?'#1d8306':'#555', border:`1px solid ${allDone?'#c8e8c0':'#e0e0e0'}`, borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>
              {allDone ? '✓ Completo' : `${pct}%`}
            </span>
          )}
          <span style={{ color: '#aaa', fontSize: 14, transition: 'transform 0.2s', display: 'inline-block', transform: aberto ? 'rotate(180deg)' : 'none' }}>▾</span>
        </div>
      </div>

      {/* Conteúdo expansível */}
      {aberto && (
        <div style={{ padding: '0 20px 20px' }}>

          {/* Barra de progresso */}
          {total > 0 && (
            <div style={{ height: 4, background: '#f0f0f0', borderRadius: 99, overflow: 'hidden', marginBottom: 14 }}>
              <div style={{ height: '100%', width: `${pct}%`, background: allDone?'#1d8306':'#820ad1', borderRadius: 99, transition: 'width 0.4s' }} />
            </div>
          )}

          {/* Sem objetivo ainda */}
          {(!objetivo || tarefas.length === 0) && !editando && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, color: '#868686', marginBottom: 10, lineHeight: 1.6 }}>
                Descreva seu objetivo e a IA criará um plano diário personalizado.
              </div>
              <textarea
                placeholder="Ex: Quero me tornar um empresário de sucesso com empresa faturando R$ 1M/mês..."
                value={novoObj}
                onChange={e => setNovoObj(e.target.value)}
                rows={2}
                style={{ width:'100%', padding:'10px 14px', border:'1.5px solid #e0e0e0', borderRadius:10, fontSize:13, fontFamily:'inherit', outline:'none', resize:'none', boxSizing:'border-box', marginBottom:8 }}
              />
              <button onClick={() => novoObj.trim() && gerarPlano(novoObj.trim())} disabled={gerando || !novoObj.trim()}
                style={{ width:'100%', padding:'11px', background:novoObj.trim()?'#820ad1':'#e0e0e0', border:'none', borderRadius:10, color:novoObj.trim()?'#fff':'#aaa', fontWeight:700, fontSize:13, cursor:novoObj.trim()?'pointer':'not-allowed', fontFamily:'inherit' }}>
                {gerando ? '✦ Gerando plano...' : '✦ Gerar rotina com IA'}
              </button>
              {erro && <div style={{ marginTop:8, padding:'8px 12px', background:'#fff5f5', borderRadius:8, fontSize:12, color:'#ff0000' }}>{erro}</div>}
            </div>
          )}

          {/* Objetivo atual + editar */}
          {objetivo && tarefas.length > 0 && !editando && (
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12, gap:8, flexWrap:'wrap' }}>
              <div style={{ fontSize:12, color:'#820ad1', fontStyle:'italic', flex:1 }}>"{objetivo}"</div>
              <button onClick={() => { setEditando(true); setNovoObj(objetivo) }}
                style={{ background:'none', border:'1px solid #e0e0e0', borderRadius:20, padding:'3px 10px', fontSize:11, color:'#868686', cursor:'pointer', fontFamily:'inherit', flexShrink:0 }}>
                Editar
              </button>
            </div>
          )}

          {/* Editar objetivo */}
          {editando && (
            <div style={{ marginBottom:14 }}>
              <textarea value={novoObj} onChange={e=>setNovoObj(e.target.value)} rows={2}
                style={{ width:'100%', padding:'10px 12px', border:'1.5px solid #820ad1', borderRadius:8, fontSize:12, fontFamily:'inherit', outline:'none', resize:'none', boxSizing:'border-box', marginBottom:8 }} />
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={() => novoObj.trim() && gerarPlano(novoObj.trim())} disabled={gerando||!novoObj.trim()}
                  style={{ flex:1, padding:'9px', background:'#820ad1', border:'none', borderRadius:8, color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
                  {gerando?'Gerando...':'✦ Regenerar plano'}
                </button>
                <button onClick={()=>setEditando(false)}
                  style={{ padding:'9px 14px', background:'#f0f0f0', border:'none', borderRadius:8, color:'#555', fontWeight:600, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {/* Lista de tarefas */}
          {tarefas.length > 0 && (
            <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:16 }}>
              {tarefas.map(t => {
                const ok  = feitas.includes(t.id)
                const cor = CAT_CORES[t.cat] || '#868686'
                return (
                  <div key={t.id} onClick={() => toggle(t.id)}
                    style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:10, border:`1.5px solid ${ok?cor+'40':'#f0f0f0'}`, background:ok?cor+'08':'#fff', cursor:'pointer', userSelect:'none', transition:'all 0.15s' }}>
                    <div style={{ width:20, height:20, borderRadius:6, border:`2px solid ${ok?cor:'#d0d0d0'}`, background:ok?cor:'#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, transition:'all 0.15s' }}>
                      {ok && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <span style={{ fontSize:13, fontWeight:500, color:ok?'#aaa':'#111', textDecoration:ok?'line-through':'none' }}>{t.nome}</span>
                      <span style={{ marginLeft:8, fontSize:10, fontWeight:700, color:cor, background:cor+'15', borderRadius:20, padding:'1px 7px' }}>{t.cat}</span>
                    </div>
                    {t.tempo && <span style={{ fontSize:10, color:'#aaa', flexShrink:0 }}>{t.tempo}</span>}
                  </div>
                )
              })}
            </div>
          )}

          {allDone && (
            <div style={{ padding:'10px', background:'#e8f5e2', borderRadius:10, border:'1px solid #c8e8c0', textAlign:'center', fontSize:13, color:'#1d8306', fontWeight:700, marginBottom:16 }}>
              Rotina completa! Você está construindo disciplina.
            </div>
          )}

          {/* ── CHAT COM A IA ── */}
          {objetivo && (
            <div style={{ borderTop:'1px solid #f0f0f0', paddingTop:14 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:10 }}>PERGUNTE À IA</div>

              {/* Histórico de mensagens — scrollável, altura máxima */}
              {chat.length > 0 && (
                <div style={{ maxHeight:280, overflowY:'auto', display:'flex', flexDirection:'column', gap:10, marginBottom:12, paddingRight:4 }}>
                  {chat.map((msg, i) => (
                    <div key={i} style={{ display:'flex', justifyContent:msg.role==='user'?'flex-end':'flex-start' }}>
                      <div style={{
                        maxWidth:'85%', padding:'9px 13px', borderRadius:12,
                        background: msg.role==='user' ? '#820ad1' : msg.erro ? '#fff5f5' : '#f5f5f5',
                        color: msg.role==='user' ? '#fff' : msg.erro ? '#ff0000' : '#333',
                        fontSize:13, lineHeight:1.55,
                        borderBottomRightRadius: msg.role==='user' ? 4 : 12,
                        borderBottomLeftRadius:  msg.role==='ai'   ? 4 : 12,
                        whiteSpace:'pre-wrap',
                      }}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {respondendo && (
                    <div style={{ display:'flex', justifyContent:'flex-start' }}>
                      <div style={{ padding:'10px 14px', borderRadius:12, background:'#f5f5f5', fontSize:13, color:'#aaa' }}>
                        ✦ Pensando...
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef}/>
                </div>
              )}

              {/* Input de pergunta */}
              <div style={{ display:'flex', gap:8 }}>
                <input
                  type="text"
                  placeholder="Pergunte algo sobre sua rotina, objetivos, disciplina..."
                  value={pergunta}
                  onChange={e => setPergunta(e.target.value)}
                  onKeyDown={e => e.key==='Enter' && !e.shiftKey && enviarPergunta()}
                  className="input-field"
                  style={{ flex:1, fontSize:13 }}
                  disabled={respondendo}
                />
                <button onClick={enviarPergunta} disabled={respondendo || !pergunta.trim()}
                  style={{ padding:'10px 16px', background: pergunta.trim()?'#820ad1':'#e0e0e0', border:'none', borderRadius:10, color: pergunta.trim()?'#fff':'#aaa', fontWeight:700, fontSize:13, cursor: pergunta.trim()?'pointer':'not-allowed', fontFamily:'inherit', flexShrink:0 }}>
                  {respondendo ? '...' : '↑'}
                </button>
              </div>

              {chat.length > 0 && (
                <button onClick={() => { setChat([]); localStorage.removeItem('rotina_chat') }}
                  style={{ marginTop:8, background:'none', border:'none', color:'#ccc', fontSize:11, cursor:'pointer', fontFamily:'inherit' }}>
                  Limpar conversa
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}


export default function Inicio() {
  const { addTransaction, transactions } = useTransactions()
  const { goals } = useGoals()
  const { nivel: nivelAtual, patamarNome: patamarLabel } = React.useMemo(() => calcNivelGlobal(transactions, goals), [transactions, goals])
  const user = auth.currentUser
  const navigate = useNavigate()

  // Request notification permission on first load
  React.useEffect(() => {
    requestNotificationPermission()
  }, [])
  const [bank, setBank]           = useState(null)
  const [type, setType]           = useState(null)
  const [value, setValue]         = useState('')
  const [date, setDate]           = useState(new Date().toISOString().split('T')[0])
  const [descricao, setDescricao] = useState('')
  const [saving, setSaving]       = useState(false)
  const [recorrente, setRecorrente] = useState(false)
  const [userBanks, setUserBanks]  = useState(() => {
    try {
      const saved = localStorage.getItem('userBanks')
      if (saved) return JSON.parse(saved)
    } catch(e) {}
    return []
  })

  useEffect(() => {
    function onStorage() {
      try {
        const saved = localStorage.getItem('userBanks')
        if (saved) setUserBanks(JSON.parse(saved))
        else setUserBanks([])
      } catch(e) {}
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function handleUserBanksChange(banks) {
    setUserBanks(banks)
    try { localStorage.setItem('userBanks', JSON.stringify(banks)) } catch(e) {}
    window.dispatchEvent(new Event('storage'))
  }
  const [success, setSuccess]     = useState(false)
  const [error, setError]         = useState(null)

  // Lembrete Google Agenda
  const [lembreteDesc,  setLembreteDesc]  = useState('')
  const [lembreteValor, setLembreteValor] = useState('')
  const [lembreteData,  setLembreteData]  = useState('')
  const [lembreteTipo,  setLembreteTipo]  = useState('receita')

  const now = new Date()
  const curMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
  const thisMonth = userBanks.length === 0 ? [] : transactions.filter(t => {
    const d = t.date instanceof Date ? t.date : new Date(t.date)
    const monthMatch = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === curMonth
    const bankMatch = userBanks.some(b => b.name === t.bank)
    return monthMatch && bankMatch
  })
  const r = thisMonth.reduce((acc, t) => {
    const v = parseFloat(t.value) || 0
    if (t.type === 'Receitas')          acc.receitas += v
    else if (t.type === 'Despesa')      acc.despesas += v
    else if (t.type === 'Investimento') acc.invest   += v
    else if (t.type === 'Custo')        acc.custos   += v
    return acc
  }, { receitas: 0, despesas: 0, invest: 0, custos: 0 })
  const saldo = r.receitas - r.despesas - r.custos - r.invest
  const saldoNegativo = saldo < 0

  async function handleSubmit() {
    if (!bank || !type || !value || !date) { alert('Preencha banco, categoria, valor e data.'); return }
    setSaving(true); setError(null)
    try {
      await addTransaction({ bank, type, value: parseFloat(String(value).replace(/\./g,'').replace(',','.')), date, descricao: descricao.trim() || null, sign: type === 'Receitas' ? '+' : '-' })
      setSuccess(true); setValue(''); setBank(null); setType(null); setDescricao('')
      setTimeout(() => setSuccess(false), 2500)
    } catch(e) { setError('Erro: ' + e.message) }
    setSaving(false)
  }

  function enviarLembrete() {
    // Verifica se logou com Google
    const provider = auth.currentUser?.providerData?.[0]?.providerId
    if (provider !== 'google.com') {
      alert('Para agendar no Google Agenda, você precisa estar logado com sua conta Google.\n\nFaça logout e entre novamente usando "Continuar com Google".')
      return
    }
    if (!lembreteDesc || !lembreteData || !lembreteValor) { alert('Preencha descrição, valor e data do lembrete.'); return }
    const d = new Date(lembreteData + 'T09:00:00')
    const dateStr = format(d, 'yyyyMMdd') + 'T090000'
    const endStr  = format(d, 'yyyyMMdd') + 'T100000'
    const emoji   = lembreteTipo === 'receita' ? '💰' : '💸'
    const valorStr = lembreteValor ? ` — R$ ${parseFloat(lembreteValor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''
    const title   = encodeURIComponent(`${emoji} ${lembreteTipo === 'receita' ? 'Receita prevista' : 'Despesa prevista'}: ${lembreteDesc}${valorStr}`)
    const details = encodeURIComponent(`Tipo: ${lembreteTipo === 'receita' ? 'Receita' : 'Despesa'}\nDescrição: ${lembreteDesc}${lembreteValor ? `\nValor: R$ ${parseFloat(lembreteValor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''}\n\nRegistrado via Controle Financeiro`)
    window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dateStr}/${endStr}&details=${details}&add=me@gmail.com`, '_blank')
    setLembreteDesc(''); setLembreteValor(''); setLembreteData('')
  }

  // Cálculo de nível inline
  const nivelData = React.useMemo(() => {
    let xp = 0
    xp += Math.min(transactions.length * 2, 200)
    const now2 = new Date()
    for (let i = 0; i < 6; i++) {
      const mn = now2.getMonth() - i
      const key = `${now2.getFullYear()}-${String(((mn%12)+12)%12+1).padStart(2,'0')}`
      const mo = transactions.filter(t => { const d=t.date instanceof Date?t.date:new Date(t.date); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`===key })
      const r=mo.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      const d=mo.filter(t=>t.type!=='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      if(r>d&&r>0) xp+=30
    }
    const inv=transactions.filter(t=>t.type==='Investimento').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    if(inv>0)xp+=50;if(inv>1000)xp+=50;if(inv>10000)xp+=100;if(inv>50000)xp+=150
    xp+=((goals||[]).filter(g=>g.concluida&&g.tipo!=='conquista').length)*50
    xp+=((goals||[]).filter(g=>g.tipo==='conquista').length)*30
    const xpMax=2000
    const nivel=Math.min(100,Math.max(1,Math.floor((xp/xpMax)*100)))
    const patamar=Math.floor((nivel-1)/10)
    const cores=['#555','#0070af','#1d8306','#81bf65','#ffd800','#ff6200','#c60d45','#820ad1','#e05500','#ffd800']
    const nomes=['Consciência','Controle','Reserva','Investidor','Multiplicador','Independência','Liberdade','Empreendedor','Magnitude','Legado']
    return { nivel, xp:Math.min(xp,xpMax), xpMax, cor:cores[patamar], nome:nomes[patamar], pct:Math.round((xp/xpMax)*100) }
  }, [transactions, goals])

  const selType = TYPES.find(t => t.name === type)

  return (
    <div className="page">

      {/* Saudação */}
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: '#fff', marginBottom: 6 }}>Olá, {user?.displayName?.split(' ')[0] || 'bom controle'}!</h1>
        <p style={{ fontSize: 13, color: '#868686', marginBottom: 4 }}>{format(now, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
        <p style={{ fontSize: 13, color: '#555', fontStyle: 'italic', marginTop: 2 }}>
          Sua vida financeira, organizada com clareza e inteligência.
        </p>
      </div>



      {/* Resumo */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }} className="resumo-grid">
        {[
          { label: 'Receitas',      value: r.receitas, color: '#1d8306', icon: '↑', path: '/receitas' },
          { label: 'Despesas',      value: r.despesas, color: '#ff0000', icon: '↓', path: '/despesas' },
          { label: 'Custos',        value: r.custos,   color: '#b07d00', icon: '●', path: '/custos' },
          { label: 'Investimentos', value: r.invest,   color: '#81bf65', icon: '↗', path: '/investimentos' },
        ].filter(k => k.value > 0).map(k => (
          <div key={k.label} className="panel inicio-kpi-card" onClick={() => navigate(k.path)} style={{ padding: '18px 20px', borderTop: `3px solid ${k.color}`, transition: 'all 0.2s', cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1, textTransform: 'uppercase' }}>{k.label}</span>
              <span style={{ fontSize: 16, color: k.color, fontWeight: 900 }}>{k.icon}</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: k.color }}>
              R$ {Math.abs(k.value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
          </div>
        ))}
        {/* Saldo do mês — só mostra se houver algum registro */}
        {(r.receitas > 0 || r.despesas > 0 || r.invest > 0 || r.custos > 0) && <div className="panel inicio-kpi-card" style={{
          padding: '18px 20px',
          background: saldoNegativo ? '#ff0000' : '#1d8306',
          borderTop: `3px solid ${saldoNegativo ? '#cc0000' : '#145c04'}`,
          transition: 'all 0.2s',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.75)', letterSpacing: 1, textTransform: 'uppercase' }}>Saldo do mês</span>
            <span style={{ fontSize: 18, color: '#fff', fontWeight: 900 }}>{saldoNegativo ? '!' : '✓'}</span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#fff', lineHeight: 1.1 }}>
            {saldoNegativo ? `- R$ ${Math.abs(saldo).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : `R$ ${saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          </div>
        </div>}
      </div>

      {/* Formulário */}
      <div className="inicio-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, alignItems: 'stretch', marginBottom: 24, gridAutoRows: '1fr' }}>

        {/* BANCO */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>Banco</p>
          <BankSelector
            selected={bank}
            onChange={setBank}
            userBanks={userBanks}
            onUserBanksChange={handleUserBanksChange}
          />
        </div>

        {/* CATEGORIA */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>Categoria</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            {TYPES.map(t => {
              const sel = type === t.name
              return (
                <div key={t.name} onClick={() => setType(t.name)} className="cat-card" style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 18px', flex: 1,
                  background: sel ? t.bg : '#f8f8f8',
                  border: `1.5px solid ${t.bg}${sel ? 'ff' : '60'}`,
                  borderRadius: 12, cursor: 'pointer', transition: 'all 0.18s',
                  boxShadow: sel ? `0 4px 16px ${t.bg}35` : 'none',
                }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: t.bg, flexShrink: 0, boxShadow: `0 0 6px ${t.bg}80` }} />
                  <span style={{ fontSize: 15, fontWeight: 700, flex: 1, color: sel ? t.text : '#333' }}>{t.name}</span>
                  {sel && <span style={{ fontSize: 12, color: t.text, opacity: 0.8 }}>✓</span>}
                </div>
              )
            })}
          </div>
        </div>

        {/* VALOR */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>Registro</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            <div className="panel" style={{ borderTop: `3px solid ${selType?.bg || '#e8e8e8'}`, padding: '14px 18px', transition: 'border-color 0.2s', flex: 2 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 8 }}>VALOR</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: selType?.bg || '#bbb' }}>R$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={value}
                  onChange={e => {
                    // allow only digits and comma/dot
                    let raw = e.target.value.replace(/[^0-9,\.]/g, '')
                    setValue(raw)
                  }}
                  onBlur={e => {
                    // format to BRL on blur
                    const num = parseFloat(e.target.value.replace(',', '.'))
                    if (!isNaN(num)) setValue(num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
                  }}
                  onFocus={e => {
                    // strip formatting on focus
                    const raw = e.target.value.replace(/\./g,'').replace(',','.')
                    const num = parseFloat(raw)
                    if (!isNaN(num)) setValue(String(num))
                    else setValue(e.target.value.replace(/[^0-9,.]/g,''))
                  }}
                  style={{ background: 'none', border: 'none', outline: 'none', fontSize: 34, fontWeight: 900, color: value ? (selType?.bg || '#111') : '#ccc', width: '100%', fontFamily: 'inherit' }}
                />
              </div>
            </div>
            <div className="panel" style={{ padding: '12px 16px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 6 }}>DATA</div>
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                style={{ background: 'none', border: 'none', outline: 'none', color: '#111', fontSize: 15, fontWeight: 600, fontFamily: 'inherit', width: '100%' }} />
            </div>
            <div className="panel" style={{ padding: '12px 16px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 6 }}>DESCRIÇÃO <span style={{ color: '#bbb', fontWeight: 400 }}>/ opcional</span></div>
              <input type="text" placeholder="Ex: conta de luz, salário..." value={descricao} onChange={e => setDescricao(e.target.value)}
                style={{ background: 'none', border: 'none', outline: 'none', color: '#333', fontSize: 14, fontFamily: 'inherit', width: '100%' }} />
            </div>
            <button onClick={handleSubmit} disabled={saving} className="btn-registrar" style={{
              width: '100%', padding: '15px', border: 'none', borderRadius: 12,
              background: selType ? selType.bg : (bank && type && value ? '#1d8306' : '#f0f0f0'),
              color: selType ? selType.text : (bank && type && value ? '#fff' : '#aaa'),
              fontSize: 15, fontWeight: 700, cursor: bank && type && value ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s', fontFamily: 'inherit',
              boxShadow: bank && type && value ? `0 4px 18px ${selType?.bg || '#1d8306'}44` : 'none',
            }}>
              {saving ? 'Salvando...' : 'Registrar movimentação'}
            </button>
            {success && <div style={{ background: '#f0faf0', border: '1px solid #1d8306', color: '#1d8306', padding: '10px 14px', borderRadius: 8, fontWeight: 700, textAlign: 'center', fontSize: 13 }}>✓ Registrado!</div>}
            {error   && <div style={{ background: '#fff0f0', border: '1px solid #ff0000', color: '#ff0000', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
          </div>
        </div>
      </div>

      {/* ── LEMBRETE + META FINANCEIRA ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 32 }} className="lembrete-meta-grid">

        {/* LEMBRETE */}
        <div className="panel" style={{ padding: '18px 20px', borderTop: '3px solid #1d8306' }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#111', marginBottom: 4 }}>Lembrete futuro</div>
          <div style={{ fontSize: 11, color: '#868686', marginBottom: 14 }}>Envie direto para o Google Agenda</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 0, borderRadius: 8, overflow: 'hidden', border: '1.5px solid #e8e8e8', alignSelf: 'flex-start' }}>
              {['receita','despesa'].map(tp => (
                <button key={tp} onClick={() => setLembreteTipo(tp)} style={{
                  padding: '8px 14px', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                  background: lembreteTipo === tp ? (tp === 'receita' ? '#1d8306' : '#ff0000') : '#fff',
                  color: lembreteTipo === tp ? '#fff' : '#888',
                  transition: 'all 0.15s', fontFamily: 'inherit',
                }}>
                  {tp === 'receita' ? 'Receita' : 'Despesa'}
                </button>
              ))}
            </div>
            <input type="text" placeholder="O que vai acontecer?" value={lembreteDesc} onChange={e => setLembreteDesc(e.target.value)}
              className="input-field" style={{ fontSize: 13, width: '100%', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="text" inputMode="decimal" placeholder="R$ 0,00" value={lembreteValor}
                onChange={e => setLembreteValor(e.target.value.replace(/[^0-9,\.]/g, ''))}
                onBlur={e => { const n=parseFloat(e.target.value.replace(',','.')); if(!isNaN(n)) setLembreteValor(n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})) }}
                onFocus={e => { const r=e.target.value.replace(/\./g,'').replace(',','.'); const n=parseFloat(r); if(!isNaN(n)) setLembreteValor(String(n)) }}
                className="input-field" style={{ flex: 1, fontSize: 13 }} />
              <input type="date" value={lembreteData} onChange={e => setLembreteData(e.target.value)}
                className="input-field" style={{ flex: 1, fontSize: 13 }} />
            </div>
            <button onClick={enviarLembrete} style={{
              padding: '10px', background: lembreteTipo === 'despesa' ? '#ff0000' : '#1d8306', border: 'none', borderRadius: 10,
              color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
            }}>
              Adicionar à Agenda
            </button>
          </div>
        </div>

        {/* META FINANCEIRA */}
        <div className="panel" style={{ padding: '18px 20px', borderTop: '3px solid #81bf65' }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#111', marginBottom: 4 }}>Metas & Conquistas</div>
          <div style={{ fontSize: 11, color: '#868686', marginBottom: 18 }}>Registre seus objetivos e celebre cada vitória</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button onClick={() => navigate('/metas', { state: { openForm: 'meta' } })} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '13px 16px', background: '#f0faf0',
              border: '1.5px solid #c8e8c0', borderRadius: 12,
              cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
              transition: 'all 0.15s',
            }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#1d8306', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#111' }}>+ Nova meta financeira</div>
                <div style={{ fontSize: 11, color: '#868686', marginTop: 1 }}>Defina um valor alvo e vá acumulando</div>
              </div>
            </button>
            <button onClick={() => navigate('/metas', { state: { openForm: 'conquista' } })} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '13px 16px', background: '#fff8e1',
              border: '1.5px solid #f0dca0', borderRadius: 12,
              cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
              transition: 'all 0.15s',
            }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#b07d00', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#111' }}>+ Registrar conquista</div>
                <div style={{ fontSize: 11, color: '#868686', marginTop: 1 }}>Celebre uma vitória, seja ela qual for</div>
              </div>
            </button>
            <button onClick={() => navigate('/metas')} style={{
              padding: '9px', background: 'none', border: '1px solid #e0e0e0',
              borderRadius: 10, color: '#868686', fontWeight: 600, fontSize: 12,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              Ver todas as metas →
            </button>
          </div>
        </div>

      </div>

      {/* Rotina Inteligente — final da página */}
      <RotinaInicio />

    </div>
  )
}
