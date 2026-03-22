import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { useGoals } from '../hooks/useGoals'
import { calcNivelGlobal, ATRIBUTOS } from '../utils/calcNivel'
import { usePonto } from '../hooks/usePonto'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const CORES = ['#868686','#0070af','#1d8306','#81bf65','#d4a000','#ff6200','#c60d45','#820ad1','#e05500','#d4a000']

// Calcula duração em segundos entre dois timestamps do Firebase ou Date
function calcSecs(entrada, saida) {
  const e = entrada?.toDate ? entrada.toDate() : new Date(entrada)
  const s = saida?.toDate   ? saida.toDate()   : new Date(saida)
  return Math.max(0, Math.floor((s - e) / 1000))
}

function secsToStr(secs, comSegundos = false) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (comSegundos) return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
  return `${h}h ${String(m).padStart(2,'0')}min`
}

export default function Ponto() {
  const { transactions }  = useTransactions()
  const { goals }         = useGoals()
  const { registros, loading, baterEntrada, baterSaida, deleteRegistro } = usePonto()
  const navigate          = useNavigate()

  const [tab, setTab]           = useState('dashboard')
  const [descricao, setDescricao] = useState('')
  const [saving, setSaving]     = useState(false)
  const [selecionados, setSelecionados] = useState([]) // ids para deleção em massa
  const [deletando, setDeletando] = useState(false)
  const [confirmarDel, setConfirmarDel] = useState(false)
  const [nivelTick, setNivelTick] = useState(0)

  // ── TIMER: `now` atualiza a cada segundo, causa re-render ──
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // Nível / missões
  const { nivel, patamarIdx, patamarNome, missoes } =
    useMemo(() => calcNivelGlobal(transactions, goals), [transactions, goals, nivelTick])
  const cor            = CORES[patamarIdx]
  const missoesPatamar = missoes.filter(m => m.p === patamarIdx)
  const concluidas     = missoesPatamar.filter(m => m.feito).length

  // Hoje no formato YYYY-MM-DD local (mesmo formato salvo no Firebase)
  const hojeStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`

  // Registro em aberto HOJE (sem saída)
  const aberto = registros.find(r => !r.saida && r.data === hojeStr)

  // Segundos decorridos desde a entrada (atualiza com `now`)
  const secsAtual = aberto
    ? Math.max(0, Math.floor((now - (aberto.entrada?.toDate ? aberto.entrada.toDate() : new Date(aberto.entrada))) / 1000))
    : 0

  // Total acumulado hoje (registros fechados + em aberto atual)
  const secsHoje = useMemo(() => {
    return registros
      .filter(r => r.data === hojeStr)
      .reduce((acc, r) => {
        if (r.saida) return acc + calcSecs(r.entrada, r.saida)
        return acc // o em aberto é somado separadamente via secsAtual
      }, 0)
  }, [registros, hojeStr])

  const totalSecsHoje = secsHoje + secsAtual

  async function handleEntrada() {
    setSaving(true)
    await baterEntrada(descricao)
    setDescricao('')
    setSaving(false)
  }

  async function handleSaida() {
    if (!aberto) return
    setSaving(true)
    await baterSaida(aberto.id, descricao || aberto.descricao)
    setDescricao('')
    setSaving(false)
  }

  function toggleSel(id) {
    setSelecionados(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  function toggleTodos() {
    if (selecionados.length === registros.length) setSelecionados([])
    else setSelecionados(registros.map(r => r.id))
  }

  async function deletarSelecionados() {
    setDeletando(true)
    for (const id of selecionados) await deleteRegistro(id)
    setSelecionados([])
    setDeletando(false)
    setConfirmarDel(false)
  }

  return (
    <div className="page" style={{ maxWidth: 640, margin: '0 auto' }}>

      {/* Header + tabs */}
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ color: '#fff', fontWeight: 900, fontSize: 26, marginBottom: 12 }}>Ponto</h1>
        <div style={{ display: 'flex', gap: 4, background: '#1a1a1a', borderRadius: 12, padding: 4, width: 'fit-content' }}>
          {[{ id:'dashboard', label:'Dashboard' }, { id:'registros', label:'Registros' }].map(t => (
            <button key={t.id} onClick={() => { setTab(t.id); setSelecionados([]) }}
              style={{ padding:'8px 22px', borderRadius:9, border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:13, fontWeight:700, transition:'all 0.15s',
                background: tab===t.id ? '#fff' : 'transparent', color: tab===t.id ? '#111' : '#555' }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ═══════════════ DASHBOARD ═══════════════ */}
      {tab === 'dashboard' && (
        <>
          {/* Card do relógio */}
          <div className="panel" style={{ padding:'28px 24px', marginBottom:16, textAlign:'center', borderTop:`3px solid ${aberto?'#ff0000':'#1d8306'}` }}>

            {/* Relógio */}
            <div style={{ fontSize:52, fontWeight:900, color:'#fff', letterSpacing:-2, lineHeight:1, marginBottom:4, fontVariantNumeric:'tabular-nums' }}>
              {String(now.getHours()).padStart(2,'0')}:{String(now.getMinutes()).padStart(2,'0')}
            </div>
            <div style={{ fontSize:13, color:'#555', marginBottom:24 }}>
              {format(now, "EEEE, dd 'de' MMMM", { locale: ptBR })}
            </div>

            {/* Status */}
            {aberto ? (
              <div style={{ marginBottom:20 }}>
                <div style={{ display:'inline-flex', alignItems:'center', gap:8, background:'#ff000012', border:'1px solid #ff000040', borderRadius:30, padding:'6px 16px', marginBottom:12 }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:'#ff0000', animation:'pulse 1.2s infinite' }}/>
                  <span style={{ fontSize:13, fontWeight:700, color:'#ff0000' }}>EM SERVIÇO</span>
                </div>
                {/* Cronômetro da sessão atual */}
                <div style={{ fontSize:38, fontWeight:900, color:'#ff0000', letterSpacing:3, fontVariantNumeric:'tabular-nums', marginBottom:6 }}>
                  {secsToStr(secsAtual, true)}
                </div>
                <div style={{ fontSize:12, color:'#555' }}>
                  Entrada às {format(aberto.entrada?.toDate ? aberto.entrada.toDate() : new Date(aberto.entrada), 'HH:mm')}
                </div>
                {/* Total acumulado */}
                {totalSecsHoje > 0 && (
                  <div style={{ marginTop:8, fontSize:13, color:'#1d8306', fontWeight:700 }}>
                    Total hoje: {secsToStr(totalSecsHoje)}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ marginBottom:20 }}>
                <div style={{ display:'inline-flex', alignItems:'center', gap:8, background:'#1d830612', border:'1px solid #1d830640', borderRadius:30, padding:'6px 16px' }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:'#1d8306' }}/>
                  <span style={{ fontSize:13, fontWeight:700, color:'#1d8306' }}>FORA DO SERVIÇO</span>
                </div>
                {totalSecsHoje > 0 && (
                  <div style={{ marginTop:10, fontSize:14, color:'#1d8306', fontWeight:700 }}>
                    Total hoje: {secsToStr(totalSecsHoje)}
                  </div>
                )}
              </div>
            )}

            {/* Input descrição */}
            <input type="text"
              placeholder={aberto ? 'No que está trabalhando? (opcional)' : 'O que vai trabalhar? (opcional)'}
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
              onKeyDown={e => e.key==='Enter' && (aberto ? handleSaida() : handleEntrada())}
              className="input-field"
              style={{ width:'100%', fontSize:14, marginBottom:14, boxSizing:'border-box', textAlign:'center' }}
            />

            {!aberto ? (
              <button onClick={handleEntrada} disabled={saving}
                style={{ width:'100%', padding:'16px', background:'#1d8306', border:'none', borderRadius:14, color:'#fff', fontSize:16, fontWeight:900, cursor:saving?'not-allowed':'pointer', fontFamily:'inherit', letterSpacing:1, opacity:saving?0.7:1 }}>
                {saving ? 'Registrando...' : '▶  BATER ENTRADA'}
              </button>
            ) : (
              <button onClick={handleSaida} disabled={saving}
                style={{ width:'100%', padding:'16px', background:'#ff0000', border:'none', borderRadius:14, color:'#fff', fontSize:16, fontWeight:900, cursor:saving?'not-allowed':'pointer', fontFamily:'inherit', letterSpacing:1, opacity:saving?0.7:1 }}>
                {saving ? 'Registrando...' : '⏹  BATER SAÍDA'}
              </button>
            )}
          </div>

          {/* Patamar + missões */}
          <div className="panel" style={{ padding:'18px 20px', borderTop:`3px solid ${cor}` }}>
            <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:14 }}>
              <div style={{ width:44, height:44, borderRadius:'50%', border:`3px solid ${cor}`, background:`${cor}15`, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <div style={{ fontSize:14, fontWeight:900, color:cor, lineHeight:1 }}>{nivel}</div>
                <div style={{ fontSize:8, color:'#555' }}>/100</div>
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14, fontWeight:900, color:'#111' }}>Patamar {patamarIdx+1} — {patamarNome}</div>
                <div style={{ fontSize:11, color:'#868686', marginTop:1 }}>{concluidas}/10 missões concluídas</div>
              </div>
            </div>
            <div style={{ height:5, background:'#f0f0f0', borderRadius:99, overflow:'hidden', marginBottom:14 }}>
              <div style={{ height:'100%', width:`${(concluidas/10)*100}%`, background:cor, borderRadius:99, transition:'width 0.5s' }}/>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {missoesPatamar.map(m => {
                const atr = ATRIBUTOS[m.tipo] || { label:m.tipo, cor:'#868686', bg:'#f5f5f5' }
                const pct = m.total>1 ? Math.min(100,(m.prog/m.total)*100) : 0
                return (
                  <div key={m.id} style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'9px 12px', borderRadius:10, border:`1px solid ${m.feito?'#c8e8c0':'#f0f0f0'}`, background:m.feito?'#f0faf0':'#fafafa' }}>
                    <div style={{ width:18, height:18, borderRadius:5, flexShrink:0, marginTop:1, background:m.feito?'#1d8306':'#fff', border:`2px solid ${m.feito?'#1d8306':'#ddd'}`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                      {m.feito && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13, fontWeight:m.feito?400:600, color:m.feito?'#aaa':'#111', textDecoration:m.feito?'line-through':'none' }}>{m.desc}</div>
                      {!m.feito && m.total>1 && (
                        <div style={{ marginTop:4 }}>
                          <div style={{ height:3, background:'#e0e0e0', borderRadius:99, overflow:'hidden' }}>
                            <div style={{ height:'100%', width:`${pct}%`, background:cor, borderRadius:99 }}/>
                          </div>
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize:10, fontWeight:700, color:atr.cor, background:atr.bg, borderRadius:20, padding:'2px 8px', flexShrink:0 }}>{atr.label}</span>
                  </div>
                )
              })}
            </div>
            <button onClick={() => navigate('/niveis')}
              style={{ width:'100%', marginTop:14, padding:'10px', background:'none', border:`1.5px solid ${cor}`, borderRadius:10, color:cor, fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>
              Ver todas as pendências em Meu Nível →
            </button>
          </div>
        </>
      )}

      {/* ═══════════════ REGISTROS ═══════════════ */}
      {tab === 'registros' && (
        <div className="panel" style={{ padding:'18px 20px' }}>

          {/* Toolbar de seleção */}
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14, flexWrap:'wrap', gap:8 }}>
            <div style={{ fontSize:12, fontWeight:700, color:'#555', letterSpacing:1 }}>
              REGISTROS ({registros.length})
            </div>
            {registros.length > 0 && (
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <button onClick={toggleTodos}
                  style={{ padding:'6px 12px', background:'#f0f0f0', border:'1px solid #e0e0e0', borderRadius:8, fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'inherit', color:'#555' }}>
                  {selecionados.length === registros.length ? 'Desmarcar todos' : 'Selecionar todos'}
                </button>
                {selecionados.length > 0 && (
                  <button onClick={() => setConfirmarDel(true)}
                    style={{ padding:'6px 14px', background:'#ff0000', border:'none', borderRadius:8, fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit', color:'#fff' }}>
                    Remover {selecionados.length} selecionado{selecionados.length>1?'s':''}
                  </button>
                )}
              </div>
            )}
          </div>

          {loading ? (
            <div style={{ textAlign:'center', color:'#aaa', padding:'30px 0', fontSize:13 }}>Carregando...</div>
          ) : registros.length === 0 ? (
            <div style={{ textAlign:'center', color:'#aaa', padding:'40px 0', fontSize:13 }}>
              Nenhum registro. Bata o ponto no Dashboard.
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {registros.map(r => {
                const e2   = r.entrada?.toDate ? r.entrada.toDate() : new Date(r.entrada)
                const s2   = r.saida?.toDate   ? r.saida.toDate()   : r.saida ? new Date(r.saida) : null
                const dur  = s2 ? secsToStr(calcSecs(r.entrada, r.saida)) : null
                const sel  = selecionados.includes(r.id)
                return (
                  <div key={r.id} onClick={() => toggleSel(r.id)}
                    style={{ display:'flex', alignItems:'center', gap:12, padding:'11px 14px', borderRadius:10, background:sel?'#fff5f5':'#f8f8f8', border:`1.5px solid ${sel?'#ffc8c8':'#f0f0f0'}`, cursor:'pointer', transition:'all 0.1s' }}>
                    {/* Checkbox */}
                    <div style={{ width:18, height:18, borderRadius:5, border:`2px solid ${sel?'#ff0000':'#ddd'}`, background:sel?'#ff0000':'#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      {sel && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:s2?'#1d8306':'#ff0000', flexShrink:0 }}/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13, fontWeight:700, color:'#111' }}>
                        {r.data} · {format(e2,'HH:mm')} {s2 ? `→ ${format(s2,'HH:mm')}` : <span style={{ color:'#ff0000' }}>→ em andamento</span>}
                      </div>
                      {r.descricao && <div style={{ fontSize:11, color:'#868686', marginTop:1 }}>{r.descricao}</div>}
                    </div>
                    {dur && <span style={{ fontSize:12, fontWeight:700, color:'#1d8306', flexShrink:0 }}>{dur}</span>}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal confirmação deleção em massa */}
      {confirmarDel && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:16 }}>
          <div style={{ background:'#fff', borderRadius:20, padding:32, maxWidth:340, width:'100%', textAlign:'center' }}>
            <div style={{ fontWeight:900, fontSize:18, marginBottom:8, color:'#111' }}>Remover {selecionados.length} registro{selecionados.length>1?'s':''}?</div>
            <div style={{ color:'#868686', fontSize:14, marginBottom:24 }}>Esta ação não pode ser desfeita.</div>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={() => setConfirmarDel(false)}
                style={{ flex:1, padding:'12px', background:'#f0f0f0', border:'none', borderRadius:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit', color:'#555' }}>
                Cancelar
              </button>
              <button onClick={deletarSelecionados} disabled={deletando}
                style={{ flex:1, padding:'12px', background:'#ff0000', border:'none', borderRadius:12, color:'#fff', fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                {deletando ? 'Removendo...' : 'Remover'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }`}</style>
    </div>
  )
}
