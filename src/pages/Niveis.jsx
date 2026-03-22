import React, { useMemo, useState, useEffect, useRef } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { useGoals } from '../hooks/useGoals'
import { auth, db } from '../firebase'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { calcNivelGlobal, ATRIBUTOS, marcarManual } from '../utils/calcNivel'

const PATAMARES_INFO = [
  { cor:'#868686', bg:'#111',    titulo:'Consciência',   faixa:'1–10',   patrimonio:'R$ 0 – R$ 1K',    mentalidade:'"O primeiro passo é enxergar a realidade sem filtros."' },
  { cor:'#0070af', bg:'#001a2e', titulo:'Controle',      faixa:'11–20',  patrimonio:'R$ 1K – R$ 10K',  mentalidade:'"Quem controla o dinheiro controla o futuro."' },
  { cor:'#1d8306', bg:'#0a1f05', titulo:'Reserva',       faixa:'21–30',  patrimonio:'R$ 10K – R$ 50K', mentalidade:'"Segurança não é sorte. É preparo."' },
  { cor:'#81bf65', bg:'#0f1f09', titulo:'Investidor',    faixa:'31–40',  patrimonio:'R$ 50K – R$ 200K',mentalidade:'"Eu compro ativos. Ativos me compram liberdade."' },
  { cor:'#d4a000', bg:'#1f1800', titulo:'Multiplicador', faixa:'41–50',  patrimonio:'R$ 200K – R$ 600K',mentalidade:'"Não ponho todos os ovos em uma cesta."' },
  { cor:'#ff6200', bg:'#1f0c00', titulo:'Independência', faixa:'51–60',  patrimonio:'R$ 600K – R$ 1,5M',mentalidade:'"Minha renda não depende do meu tempo."' },
  { cor:'#c60d45', bg:'#1f0008', titulo:'Liberdade',     faixa:'61–70',  patrimonio:'R$ 1,5M – R$ 5M', mentalidade:'"Trabalho porque quero, não porque preciso."' },
  { cor:'#820ad1', bg:'#12001f', titulo:'Empreendedor',  faixa:'71–80',  patrimonio:'R$ 5M – R$ 15M',  mentalidade:'"Eu crio empregos. Eu crio valor. Eu crio impacto."' },
  { cor:'#e05500', bg:'#1f0c00', titulo:'Magnitude',     faixa:'81–90',  patrimonio:'R$ 15M – R$ 50M', mentalidade:'"Construo sistemas. Sistemas constroem fortunas."' },
  { cor:'#d4a000', bg:'#1a1500', titulo:'Legado',        faixa:'91–100', patrimonio:'R$ 50M+',         mentalidade:'"Não construo para mim. Construo para quem vem depois."' },
]

const IconCheck = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
const IconLock  = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
const IconCam   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
const IconUser  = () => <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>

export default function Niveis() {
  const { transactions } = useTransactions()
  const { goals }        = useGoals()
  const user             = auth.currentUser
  const [selPat, setSelPat]       = useState(null)
  const [photo, setPhoto]         = useState(user?.photoURL || '')
  const [uploading, setUploading] = useState(false)
  const [tick, setTick]           = useState(0)
  const inputRef = useRef()

  useEffect(() => {
    if (!user) return
    getDoc(doc(db, 'profiles', user.uid)).then(snap => {
      if (snap.exists() && snap.data().photoURL) setPhoto(snap.data().photoURL)
    }).catch(()=>{})
  }, [user])

  async function handlePhoto(e) {
    const file = e.target.files?.[0]
    if (!file || !user) return
    setUploading(true)
    const reader = new FileReader()
    reader.onload = async ev => {
      const b64 = ev.target.result
      setPhoto(b64)
      try { await setDoc(doc(db,'profiles',user.uid), { photoURL: b64 }, { merge:true }) } catch(e){}
      setUploading(false)
    }
    reader.readAsDataURL(file)
  }

  function toggleManual(id, atualFeito) {
    marcarManual(id, !atualFeito)
    setTick(n => n+1)
  }

  const { nivel, xp, xpMax, patamarIdx, patamarNome, missoes } =
    useMemo(() => calcNivelGlobal(transactions, goals), [transactions, goals, tick])

  const pat    = PATAMARES_INFO[patamarIdx]
  const xpPct  = Math.round((xp / xpMax) * 100)
  const nivelNoPat = nivel - (patamarIdx * 10)

  const missoesAtuais    = missoes.filter(m => m.p === patamarIdx)
  const missoesPendentes = missoesAtuais.filter(m => !m.feito)
  const missoesFeitas    = missoesAtuais.filter(m => m.feito)

  return (
    <div className="page" style={{ maxWidth: 780, margin: '0 auto' }}>

      {/* ── CARD DE PERFIL ── */}
      <div style={{ borderRadius:20, border:`2px solid ${pat.cor}`, background:pat.bg, padding:'24px', marginBottom:20, position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:-50, right:-50, width:180, height:180, borderRadius:'50%', background:pat.cor, opacity:0.07, pointerEvents:'none' }}/>

        <div style={{ display:'flex', alignItems:'flex-start', gap:20, marginBottom:20, flexWrap:'wrap' }}>
          {/* Avatar + upload */}
          <div style={{ position:'relative', flexShrink:0 }}>
            <div onClick={() => inputRef.current?.click()}
              style={{ width:80, height:80, borderRadius:'50%', border:`3px solid ${pat.cor}`, background:`${pat.cor}15`, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', overflow:'hidden', position:'relative' }}>
              {photo
                ? <img src={photo} alt="avatar" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                : <span style={{ color:pat.cor }}><IconUser/></span>
              }
              <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.45)', display:'flex', alignItems:'center', justifyContent:'center', opacity:0, transition:'opacity 0.2s' }}
                onMouseEnter={e=>e.currentTarget.style.opacity=1} onMouseLeave={e=>e.currentTarget.style.opacity=0}>
                <span style={{ color:'#fff' }}><IconCam/></span>
              </div>
            </div>
            <input ref={inputRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handlePhoto}/>
            <div style={{ position:'absolute', bottom:-6, left:'50%', transform:'translateX(-50%)', background:pat.cor, color:patamarIdx===4||patamarIdx===9?'#252525':'#fff', borderRadius:20, padding:'2px 9px', fontSize:11, fontWeight:900, whiteSpace:'nowrap' }}>
              Nv. {nivel}
            </div>
          </div>

          {/* Info */}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:20, fontWeight:900, color:'#fff', marginBottom:2 }}>
              {user?.displayName?.split(' ')[0] || 'Usuário'}
            </div>
            <div style={{ fontSize:13, color:pat.cor, fontWeight:700, marginBottom:8 }}>
              {pat.titulo} · Patamar {patamarIdx+1}/10 · {pat.patrimonio}
            </div>
            <div style={{ fontSize:13, fontStyle:'italic', color:pat.cor, marginBottom:8 }}>{pat.mentalidade}</div>
            <button onClick={() => inputRef.current?.click()} disabled={uploading}
              style={{ display:'inline-flex', alignItems:'center', gap:6, background:'none', border:`1px solid ${pat.cor}40`, borderRadius:8, padding:'5px 12px', color:pat.cor, fontSize:11, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
              <IconCam/> {uploading ? 'Enviando...' : 'Alterar foto'}
            </button>
          </div>

          {/* Stats rápidos */}
          <div style={{ display:'flex', flexDirection:'column', gap:6, flexShrink:0 }}>
            {[
              { l:'MISSÕES FEITAS', v:`${missoesFeitas.length}/10`, c:pat.cor },
              { l:'NÍVEL NO PATAMAR', v:`${Math.max(1,nivelNoPat)}/10`, c:'#868686' },
            ].map((s,i) => (
              <div key={i} style={{ textAlign:'center', background:'#ffffff08', borderRadius:10, padding:'8px 14px', border:`1px solid ${pat.cor}20` }}>
                <div style={{ fontSize:9, fontWeight:700, color:'#555', letterSpacing:1 }}>{s.l}</div>
                <div style={{ fontSize:17, fontWeight:900, color:s.c, marginTop:2 }}>{s.v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Barra XP */}
        <div style={{ marginBottom:4 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
            <span style={{ fontSize:11, fontWeight:700, color:'#555', letterSpacing:1 }}>PROGRESSO DO PATAMAR</span>
            <span style={{ fontSize:11, fontWeight:700, color:pat.cor }}>{xp} / {xpMax} missões</span>
          </div>
          <div style={{ height:8, background:'#1a1a1a', borderRadius:99, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${xpPct}%`, background:`linear-gradient(90deg,${pat.cor}88,${pat.cor})`, borderRadius:99, transition:'width 0.8s' }}/>
          </div>
        </div>
      </div>

      {/* ── MISSÕES DO PATAMAR ATUAL ── */}
      <div className="panel" style={{ marginBottom:16, padding:'20px 22px', borderTop:`3px solid ${pat.cor}` }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16, flexWrap:'wrap', gap:10 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:900, color:'#111' }}>O que você precisa fazer</div>
            <div style={{ fontSize:12, color:'#868686', marginTop:2 }}>
              Patamar {patamarIdx+1} — {pat.titulo} ·{' '}
              {missoesPendentes.length === 0
                ? 'Todas concluídas!'
                : `${missoesPendentes.length} pendente${missoesPendentes.length>1?'s':''}`}
            </div>
          </div>
          <div style={{ background:`${pat.cor}12`, border:`1px solid ${pat.cor}30`, borderRadius:12, padding:'8px 16px', textAlign:'center' }}>
            <div style={{ fontSize:20, fontWeight:900, color:pat.cor }}>{missoesFeitas.length}/10</div>
            <div style={{ fontSize:10, color:'#868686', fontWeight:700 }}>FEITAS</div>
          </div>
        </div>

        {/* Pendentes */}
        {missoesPendentes.length > 0 && (
          <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom: missoesFeitas.length>0?16:0 }}>
            {missoesPendentes.map(m => {
              const atr = ATRIBUTOS[m.tipo]
              const pct = m.total>1 ? Math.min(100, (m.prog/m.total)*100) : 0
              return (
                <div key={m.id} style={{ borderRadius:12, border:'1.5px solid #f0f0f0', background:'#fafafa', overflow:'hidden' }}>
                  <div style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'12px 14px' }}>
                    {/* Checkbox manual ou indicador auto */}
                    {!m.auto ? (
                      <div onClick={() => toggleManual(m.id, m.feito)}
                        style={{ width:24, height:24, borderRadius:7, border:`2px solid ${atr.cor}`, background:m.feito?atr.cor:'#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1, cursor:'pointer', transition:'all 0.15s' }}>
                        {m.feito && <IconCheck/>}
                      </div>
                    ) : (
                      <div style={{ width:24, height:24, borderRadius:7, border:`2px dashed ${atr.cor}50`, background:'#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1 }}>
                        <div style={{ width:8, height:8, borderRadius:'50%', background:`${atr.cor}50` }}/>
                      </div>
                    )}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:14, fontWeight:700, color:'#111', marginBottom:3 }}>{m.desc}</div>
                      {m.dica && <div style={{ fontSize:12, color:'#868686', lineHeight:1.4 }}>{m.dica}</div>}
                      {!m.auto && <div style={{ fontSize:11, color:atr.cor, marginTop:3, fontStyle:'italic' }}>Marque quando concluir</div>}
                      {m.auto && m.total>1 && (
                        <div style={{ marginTop:8 }}>
                          <div style={{ height:4, background:'#e8e8e8', borderRadius:99, overflow:'hidden' }}>
                            <div style={{ height:'100%', width:`${pct}%`, background:atr.cor, borderRadius:99 }}/>
                          </div>
                          <div style={{ fontSize:10, color:'#aaa', marginTop:2 }}>
                            {m.money
                              ? `R$ ${Math.round(m.prog).toLocaleString('pt-BR')} / R$ ${m.total.toLocaleString('pt-BR')}`
                              : `${m.prog} / ${m.total}`} · {pct.toFixed(0)}%
                          </div>
                        </div>
                      )}
                    </div>
                    {/* Badge de atributo */}
                    <span style={{ fontSize:10, fontWeight:700, color:atr.cor, background:atr.bg, borderRadius:20, padding:'3px 10px', flexShrink:0, whiteSpace:'nowrap', border:`1px solid ${atr.cor}30` }}>
                      {atr.label}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Feitas */}
        {missoesFeitas.length > 0 && (
          <>
            <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:8 }}>CONCLUÍDAS</div>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {missoesFeitas.map(m => {
                const atr = ATRIBUTOS[m.tipo]
                return (
                  <div key={m.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', borderRadius:10, background:'#f0faf0', border:'1px solid #c8e8c0' }}>
                    <div style={{ width:22, height:22, borderRadius:7, background:'#1d8306', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      <IconCheck/>
                    </div>
                    <span style={{ fontSize:13, color:'#555', flex:1 }}>{m.desc}</span>
                    <span style={{ fontSize:10, fontWeight:700, color:atr.cor, background:atr.bg, borderRadius:20, padding:'2px 8px', flexShrink:0 }}>
                      {atr.label}
                    </span>
                    {/* Permite desmarcar missões manuais */}
                    {!m.auto && (
                      <button onClick={() => toggleManual(m.id, true)}
                        style={{ background:'none', border:'none', color:'#ccc', cursor:'pointer', fontSize:14, padding:'0 2px', fontFamily:'inherit' }}>×</button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* ── MAPA DE PATAMARES ── */}
      <div className="panel" style={{ padding:'18px 20px' }}>
        <div style={{ fontSize:11, fontWeight:700, color:'#555', letterSpacing:1, marginBottom:14 }}>MAPA — 10 PATAMARES × 10 NÍVEIS</div>
        <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
          {PATAMARES_INFO.map((p, i) => {
            const isAtual    = i === patamarIdx
            const isConcluido= i < patamarIdx
            const isLocked   = i > patamarIdx
            const missoesP   = missoes.filter(m => m.p === i)
            const feitasP    = missoesP.filter(m => m.feito).length
            return (
              <div key={i} onClick={() => setSelPat(selPat===i?null:i)}
                style={{ borderRadius:12, border:`1.5px solid ${isAtual?p.cor:isConcluido?`${p.cor}50`:'#1a1a1a'}`, background:isAtual?p.bg:'#0a0a0a', padding:'12px 16px', cursor:'pointer', opacity:isLocked?0.4:1, transition:'all 0.2s' }}>
                <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{ width:40, height:40, borderRadius:10, background:isAtual||isConcluido?`${p.cor}20`:'#111', border:`1.5px solid ${isAtual||isConcluido?p.cor:'#222'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color:p.cor }}>
                    {isConcluido
                      ? <IconCheck/>
                      : isLocked
                      ? <span style={{ color:'#333' }}><IconLock/></span>
                      : <span style={{ fontSize:13, fontWeight:900 }}>{Math.max(1, nivel-(patamarIdx*10))}</span>}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                      <span style={{ fontSize:13, fontWeight:900, color:isAtual||isConcluido?'#fff':'#444' }}>{p.titulo}</span>
                      <span style={{ fontSize:10, color:'#444' }}>Níveis {p.faixa}</span>
                      {isAtual && <span style={{ background:p.cor, color:i===4||i===9?'#252525':'#fff', borderRadius:20, padding:'1px 8px', fontSize:10, fontWeight:700 }}>ATUAL</span>}
                      {isConcluido && <span style={{ background:'#1d830618', color:'#1d8306', borderRadius:20, padding:'1px 8px', fontSize:10, fontWeight:700 }}>✓</span>}
                    </div>
                    <div style={{ fontSize:11, color:'#444', marginTop:2 }}>{p.patrimonio}</div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                    <span style={{ fontSize:11, color:'#555' }}>{feitasP}/10</span>
                    <span style={{ color:'#333', fontSize:12, transition:'transform 0.2s', transform:selPat===i?'rotate(180deg)':'none', display:'inline-block' }}>▾</span>
                  </div>
                </div>

                {/* Expandido */}
                {selPat === i && (
                  <div style={{ marginTop:12, paddingTop:12, borderTop:`1px solid ${p.cor}20` }}>
                    <div style={{ fontSize:12, color:'#868686', marginBottom:10, fontStyle:'italic' }}>{p.mentalidade}</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                      {missoesP.map(m => {
                        const atr = ATRIBUTOS[m.tipo]
                        return (
                          <div key={m.id} style={{ display:'flex', alignItems:'center', gap:8 }}>
                            <div style={{ width:16, height:16, borderRadius:4, background:m.feito?'#1d8306':'transparent', border:`1.5px solid ${m.feito?'#1d8306':'#333'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                              {m.feito && <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                            </div>
                            <span style={{ fontSize:12, color:m.feito?'#555':'#444', flex:1 }}>{m.desc}</span>
                            <span style={{ fontSize:9, fontWeight:700, color:atr.cor, background:atr.bg, borderRadius:20, padding:'1px 7px', flexShrink:0 }}>{atr.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
