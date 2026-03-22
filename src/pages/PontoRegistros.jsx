import React, { useMemo, useState } from 'react'
import { usePonto } from '../hooks/usePonto'
import { useTransactions } from '../hooks/useTransactions'
import { useGoals } from '../hooks/useGoals'
import { calcNivelGlobal, ATRIBUTOS } from '../utils/calcNivel'
import { differenceInMinutes, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useNavigate } from 'react-router-dom'

function toDate(ts) {
  if (!ts) return null
  return ts?.toDate ? ts.toDate() : new Date(ts)
}
function fmtH(mins) {
  if (!mins) return '0h 00min'
  return `${Math.floor(mins/60)}h ${String(mins%60).padStart(2,'0')}min`
}
function horaStr(ts) {
  const d = toDate(ts)
  if (!d) return '--:--'
  return format(d,'HH:mm')
}

const PATAMARES_CORES = ['#868686','#0070af','#1d8306','#81bf65','#d4a000','#ff6200','#c60d45','#820ad1','#e05500','#d4a000']
const PATAMARES_NOMES = ['Consciência','Controle','Reserva','Investidor','Multiplicador','Independência','Liberdade','Empreendedor','Magnitude','Legado']

export default function PontoRegistros() {
  const { registros, loading, deleteRegistro } = usePonto()
  const { transactions }   = useTransactions()
  const { goals }          = useGoals()
  const navigate           = useNavigate()
  const [confirmDel, setConfirmDel] = useState(null)
  const [filtroMes, setFiltroMes]   = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
  })
  const [expandedDia, setExpandedDia] = useState(null)

  const { patamarIdx, missoes } = useMemo(() => calcNivelGlobal(transactions, goals), [transactions, goals])

  // Filtra registros pelo mês selecionado
  const filtrados = useMemo(() => registros.filter(r => {
    const d = r.data || ''
    return d.startsWith(filtroMes)
  }), [registros, filtroMes])

  // Agrupa por dia
  const porDia = useMemo(() => {
    const map = {}
    filtrados.forEach(r => {
      const dia = r.data || 'sem-data'
      if (!map[dia]) map[dia] = []
      map[dia].push(r)
    })
    return Object.entries(map).sort((a,b) => b[0].localeCompare(a[0]))
  }, [filtrados])

  // Total do mês
  const totalMinsMes = filtrados.filter(r=>r.saida).reduce((s,r) => {
    const e = toDate(r.entrada), sd = toDate(r.saida)
    return s + (e && sd ? Math.max(0, differenceInMinutes(sd,e)) : 0)
  }, 0)

  if (loading) return <div className="page" style={{ color:'#fff' }}>Carregando...</div>

  return (
    <div className="page">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12, marginBottom:20 }}>
        <div>
          <h1 style={{ color:'#fff', fontWeight:900, fontSize:26, marginBottom:4 }}>Registros de Ponto</h1>
          <div style={{ fontSize:13, color:'#868686' }}>Histórico completo de entradas, saídas e missões trabalhadas</div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => navigate('/ponto')} style={{ padding:'9px 16px', background:'#1d8306', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
            Bater Ponto
          </button>
          <button onClick={() => navigate('/ponto/dashboard')} style={{ padding:'9px 16px', background:'none', border:'1px solid #333', borderRadius:10, color:'#868686', fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
            Dashboard
          </button>
        </div>
      </div>

      {/* Filtro + resumo do mês */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16, flexWrap:'wrap' }}>
        <input type="month" value={filtroMes} onChange={e => setFiltroMes(e.target.value)}
          style={{ padding:'9px 14px', border:'1.5px solid #e0e0e0', borderRadius:8, fontSize:13, fontFamily:'inherit', outline:'none', colorScheme:'light' }} />
        <div style={{ background:'#f0faf0', border:'1px solid #c8e8c0', borderRadius:20, padding:'5px 14px', fontSize:13, fontWeight:700, color:'#1d8306' }}>
          {fmtH(totalMinsMes)} no mês
        </div>
        <div style={{ fontSize:12, color:'#868686' }}>
          {filtrados.length} registro{filtrados.length!==1?'s':''} · {new Set(filtrados.map(r=>r.data)).size} dias
        </div>
      </div>

      {/* Lista por dia */}
      {porDia.length === 0 ? (
        <div className="panel" style={{ textAlign:'center', padding:40, color:'#999', fontSize:13 }}>
          Nenhum registro neste período.
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {porDia.map(([dia, regs]) => {
            const diaDt   = new Date(dia+'T12:00:00')
            const isHoje  = dia === new Date().toISOString().split('T')[0]
            const totalDia = regs.filter(r=>r.saida).reduce((s,r) => {
              const e = toDate(r.entrada), sd = toDate(r.saida)
              return s + (e && sd ? Math.max(0,differenceInMinutes(sd,e)) : 0)
            }, 0)
            const expanded = expandedDia === dia

            // Missões registradas neste dia (por descricao do ponto)
            const missoesDia = regs
              .filter(r => r.descricao)
              .map(r => r.descricao)
              .filter(Boolean)

            return (
              <div key={dia} className="panel" style={{ padding:0, overflow:'hidden', borderTop: isHoje?`3px solid #1d8306`:undefined }}>
                {/* Header do dia */}
                <div onClick={() => setExpandedDia(expanded ? null : dia)}
                  style={{ padding:'14px 18px', cursor:'pointer', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:8, background: isHoje?'#f0faf0':'transparent', borderBottom: expanded?'1px solid #f0f0f0':'none' }}>
                  <div>
                    <div style={{ fontWeight:900, fontSize:15, color:'#111', display:'flex', alignItems:'center', gap:8 }}>
                      {format(diaDt,"EEEE, dd 'de' MMMM",{locale:ptBR})}
                      {isHoje && <span style={{ background:'#1d8306', color:'#fff', borderRadius:20, padding:'1px 8px', fontSize:10, fontWeight:700 }}>HOJE</span>}
                    </div>
                    <div style={{ fontSize:11, color:'#868686', marginTop:2 }}>
                      {regs.length} registro{regs.length!==1?'s':''}
                      {missoesDia.length > 0 && ` · ${missoesDia.length} missão${missoesDia.length!==1?'ões':''} trabalhada${missoesDia.length!==1?'s':''}`}
                    </div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    {totalDia > 0 && (
                      <span style={{ background:'#e8f5e2', border:'1px solid #c8e8c0', borderRadius:20, padding:'4px 12px', fontSize:13, fontWeight:700, color:'#1d8306' }}>
                        {fmtH(totalDia)}
                      </span>
                    )}
                    <span style={{ color:'#aaa', fontSize:14, transition:'transform 0.2s', transform:expanded?'rotate(180deg)':'none', display:'inline-block' }}>▾</span>
                  </div>
                </div>

                {/* Registros expandidos */}
                {expanded && (
                  <div style={{ padding:'12px 18px' }}>
                    {/* Timeline de entrada/saída */}
                    <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom: missoesDia.length>0?14:0 }}>
                      {regs.map((r,i) => {
                        const e    = toDate(r.entrada)
                        const s    = toDate(r.saida)
                        const mins = e && s ? differenceInMinutes(s,e) : null
                        const aberto = !r.saida
                        return (
                          <div key={r.id} style={{ display:'flex', gap:12, alignItems:'flex-start', padding:'10px 12px', borderRadius:10, background:'#f8f8f8', border:'1px solid #f0f0f0' }}>
                            {/* Dot */}
                            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:2, flexShrink:0, paddingTop:3 }}>
                              <div style={{ width:10, height:10, borderRadius:'50%', background: aberto?'#ff0000':'#1d8306' }}/>
                              {s && <div style={{ width:1, height:20, background:'#e0e0e0' }}/>}
                            </div>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', marginBottom:2 }}>
                                <span style={{ fontSize:15, fontWeight:900, color:'#111' }}>{horaStr(r.entrada)}</span>
                                {s && <><span style={{ color:'#aaa', fontSize:13 }}>→</span><span style={{ fontSize:15, fontWeight:900, color:'#111' }}>{horaStr(r.saida)}</span></>}
                                {aberto && <span style={{ background:'#fff5f5', color:'#ff0000', borderRadius:20, padding:'1px 8px', fontSize:10, fontWeight:700 }}>Em aberto</span>}
                                {mins !== null && <span style={{ background:'#e8f5e2', color:'#1d8306', borderRadius:20, padding:'1px 8px', fontSize:11, fontWeight:700 }}>{fmtH(mins)}</span>}
                              </div>
                              {r.descricao && (
                                <div style={{ fontSize:12, color:'#555', lineHeight:1.4 }}>
                                  <span style={{ fontWeight:600 }}>Missão: </span>{r.descricao}
                                </div>
                              )}
                            </div>
                            <button onClick={() => setConfirmDel(r.id)} style={{ background:'none', border:'none', color:'#ddd', cursor:'pointer', fontSize:16, padding:'0 2px', flexShrink:0 }}>×</button>
                          </div>
                        )
                      })}
                    </div>

                    {/* Missões trabalhadas neste dia */}
                    {missoesDia.length > 0 && (
                      <div style={{ borderTop:'1px solid #f0f0f0', paddingTop:10 }}>
                        <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:8 }}>MISSÕES TRABALHADAS</div>
                        <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                          {missoesDia.map((desc,i) => {
                            // Tenta casar com missão real pelo texto
                            const missaoReal = missoes.find(m => m.desc.toLowerCase().includes(desc.toLowerCase().slice(0,20)) || desc.toLowerCase().includes(m.desc.toLowerCase().slice(0,20)))
                            const atr = missaoReal ? ATRIBUTOS[missaoReal.tipo] : { label:'Geral', cor:'#868686', bg:'#f0f0f0' }
                            return (
                              <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 10px', borderRadius:8, background:atr.bg, border:`1px solid ${atr.cor}20` }}>
                                <div style={{ width:6, height:6, borderRadius:'50%', background:atr.cor, flexShrink:0 }}/>
                                <span style={{ fontSize:12, color:'#333', flex:1 }}>{desc}</span>
                                <span style={{ fontSize:9, fontWeight:700, color:atr.cor, background:'#fff', borderRadius:20, padding:'1px 7px', border:`1px solid ${atr.cor}30` }}>
                                  {atr.label}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Modal delete */}
      {confirmDel && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:16 }}>
          <div style={{ background:'#fff',borderRadius:20,padding:32,maxWidth:340,width:'100%',textAlign:'center' }}>
            <div style={{ fontWeight:900,fontSize:18,marginBottom:8,color:'#111' }}>Excluir registro?</div>
            <div style={{ color:'#868686',fontSize:14,marginBottom:24 }}>Esta ação não pode ser desfeita.</div>
            <div style={{ display:'flex',gap:10 }}>
              <button style={{ flex:1,padding:'12px',background:'#f0f0f0',border:'none',borderRadius:12,fontWeight:700,cursor:'pointer',fontFamily:'inherit',color:'#555' }} onClick={() => setConfirmDel(null)}>Cancelar</button>
              <button style={{ flex:1,padding:'12px',background:'#ff0000',border:'none',borderRadius:12,color:'#fff',fontWeight:700,cursor:'pointer',fontFamily:'inherit' }} onClick={async()=>{await deleteRegistro(confirmDel);setConfirmDel(null)}}>Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
