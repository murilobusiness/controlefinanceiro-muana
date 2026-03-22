import React, { useMemo } from 'react'
import { usePonto } from '../hooks/usePonto'
import { useTransactions } from '../hooks/useTransactions'
import { useGoals } from '../hooks/useGoals'
import { calcNivelGlobal, ATRIBUTOS } from '../utils/calcNivel'
import { differenceInMinutes, format, startOfWeek, endOfWeek, eachDayOfInterval, subWeeks } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useNavigate } from 'react-router-dom'

function toDate(ts) {
  if (!ts) return null
  return ts?.toDate ? ts.toDate() : new Date(ts)
}
function durMin(entrada, saida) {
  const e = toDate(entrada), s = toDate(saida)
  if (!e || !s) return 0
  return Math.max(0, differenceInMinutes(s, e))
}
function fmtH(mins) {
  const h = Math.floor(mins/60), m = mins%60
  return `${h}h ${String(m).padStart(2,'0')}min`
}

const PATAMARES_CORES = ['#868686','#0070af','#1d8306','#81bf65','#d4a000','#ff6200','#c60d45','#820ad1','#e05500','#d4a000']
const PATAMARES_NOMES = ['Consciência','Controle','Reserva','Investidor','Multiplicador','Independência','Liberdade','Empreendedor','Magnitude','Legado']

export default function PontoDashboard() {
  const { registros, loading } = usePonto()
  const { transactions }       = useTransactions()
  const { goals }              = useGoals()
  const navigate               = useNavigate()

  const { nivel, patamarIdx, missoes } = useMemo(() => calcNivelGlobal(transactions, goals), [transactions, goals])
  const cor = PATAMARES_CORES[patamarIdx]

  const agora = new Date()

  // ── Semanas (últimas 6) ──
  const semanas = useMemo(() => {
    const result = []
    for (let i = 5; i >= 0; i--) {
      const inicioSem = startOfWeek(subWeeks(agora, i), { weekStartsOn: 1 })
      const fimSem    = endOfWeek(subWeeks(agora, i),   { weekStartsOn: 1 })
      const dias      = eachDayOfInterval({ start: inicioSem, end: fimSem })
      const label     = `${format(inicioSem,'dd/MM')} – ${format(fimSem,'dd/MM')}`
      const isAtual   = i === 0

      let totalMins = 0
      let diasAtivos = 0
      dias.forEach(dia => {
        const diaStr = dia.toISOString().split('T')[0]
        const regsD  = registros.filter(r => r.data === diaStr && r.saida)
        const minsD  = regsD.reduce((s,r) => s + durMin(r.entrada, r.saida), 0)
        if (minsD > 0) diasAtivos++
        totalMins += minsD
      })
      result.push({ label, inicioSem, fimSem, dias, totalMins, diasAtivos, isAtual })
    }
    return result
  }, [registros])

  const maxMins = Math.max(...semanas.map(s => s.totalMins), 1)

  // ── Stats gerais ──
  const totalMinsAll  = registros.filter(r=>r.saida).reduce((s,r)=>s+durMin(r.entrada,r.saida),0)
  const diasAtivosAll = new Set(registros.filter(r=>r.saida).map(r=>r.data)).size
  const mediaMinsDia  = diasAtivosAll > 0 ? Math.floor(totalMinsAll/diasAtivosAll) : 0

  // ── Distribuição por patamar ──
  const distribuicaoPat = useMemo(() => {
    const map = {}
    registros.filter(r=>r.saida).forEach(r => {
      const p = r.patamarIdx ?? 0
      if (!map[p]) map[p] = 0
      map[p] += durMin(r.entrada, r.saida)
    })
    return map
  }, [registros])

  // ── Missões pendentes do patamar atual ──
  const pendentes = missoes.filter(m => m.p === patamarIdx && !m.feito)
  const feitas    = missoes.filter(m => m.p === patamarIdx && m.feito)

  if (loading) return <div className="page" style={{ color:'#fff' }}>Carregando...</div>

  return (
    <div className="page">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12, marginBottom:20 }}>
        <div>
          <h1 style={{ color:'#fff', fontWeight:900, fontSize:26, marginBottom:4 }}>Dashboard do Ponto</h1>
          <div style={{ fontSize:13, color:'#868686' }}>Acompanhe sua evolução semanal e o progresso dos patamares</div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => navigate('/ponto')} style={{ padding:'9px 16px', background:'#1d8306', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
            Bater Ponto
          </button>
          <button onClick={() => navigate('/ponto/registros')} style={{ padding:'9px 16px', background:'none', border:'1px solid #333', borderRadius:10, color:'#868686', fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
            Registros
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(130px,1fr))', gap:10, marginBottom:20 }}>
        {[
          { label:'TOTAL TRABALHADO', value: fmtH(totalMinsAll),    color:'#1d8306' },
          { label:'DIAS ATIVOS',      value: `${diasAtivosAll}d`,   color:'#81bf65' },
          { label:'MÉDIA POR DIA',    value: fmtH(mediaMinsDia),    color:'#b07d00' },
          { label:'REGISTROS',        value: registros.length,      color:'#868686' },
          { label:'NÍVEL ATUAL',      value: nivel,                 color: cor       },
          { label:'PATAMAR',          value: PATAMARES_NOMES[patamarIdx].slice(0,8), color: cor },
        ].map((s,i) => (
          <div key={i} className="panel" style={{ padding:'12px 14px', textAlign:'center' }}>
            <div style={{ fontSize:9, fontWeight:700, color:'#555', letterSpacing:1, marginBottom:5 }}>{s.label}</div>
            <div style={{ fontSize:16, fontWeight:900, color:s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Gráfico de horas semanais */}
      <div className="panel" style={{ marginBottom:16, padding:'20px 22px' }}>
        <div style={{ fontSize:12, fontWeight:700, color:'#555', letterSpacing:1, marginBottom:16 }}>
          HORAS TRABALHADAS — ÚLTIMAS 6 SEMANAS
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'flex-end', height:160 }}>
          {semanas.map((s,i) => {
            const pct    = maxMins > 0 ? (s.totalMins / maxMins) : 0
            const barH   = Math.max(4, pct * 130)
            const isAtual = s.isAtual
            return (
              <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                {/* Valor */}
                <div style={{ fontSize:10, fontWeight:700, color: isAtual?cor:'#555', whiteSpace:'nowrap' }}>
                  {s.totalMins > 0 ? fmtH(s.totalMins) : '--'}
                </div>
                {/* Barra */}
                <div style={{ width:'100%', display:'flex', alignItems:'flex-end', height:130 }}>
                  <div style={{
                    width:'100%', height: barH, borderRadius:'6px 6px 0 0',
                    background: isAtual ? cor : `${cor}50`,
                    transition:'height 0.5s ease',
                    position:'relative',
                  }}>
                    {isAtual && (
                      <div style={{ position:'absolute', top:-2, left:'50%', transform:'translateX(-50%)', width:6, height:6, borderRadius:'50%', background:cor }} />
                    )}
                  </div>
                </div>
                {/* Label */}
                <div style={{ fontSize:9, color: isAtual?'#fff':'#444', textAlign:'center', whiteSpace:'nowrap', fontWeight: isAtual?700:400 }}>
                  {s.label}
                </div>
                <div style={{ fontSize:9, color:'#444' }}>
                  {s.diasAtivos} dia{s.diasAtivos!==1?'s':''}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Horas por dia da semana atual */}
      {semanas[5] && (
        <div className="panel" style={{ marginBottom:16, padding:'20px 22px' }}>
          <div style={{ fontSize:12, fontWeight:700, color:'#555', letterSpacing:1, marginBottom:14 }}>
            SEMANA ATUAL — DIA A DIA
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:6 }}>
            {semanas[5].dias.map(dia => {
              const diaStr = dia.toISOString().split('T')[0]
              const regsD  = registros.filter(r => r.data === diaStr && r.saida)
              const minsD  = regsD.reduce((s,r) => s + durMin(r.entrada, r.saida), 0)
              const isHoje = diaStr === agora.toISOString().split('T')[0]
              const temReg = minsD > 0
              return (
                <div key={diaStr} style={{ textAlign:'center', padding:'10px 4px', borderRadius:10, border:`1.5px solid ${isHoje?cor:'#f0f0f0'}`, background: temReg?`${cor}10`:'#fafafa' }}>
                  <div style={{ fontSize:10, color:'#868686', marginBottom:4 }}>
                    {format(dia,'EEE',{locale:ptBR}).toUpperCase().slice(0,3)}
                  </div>
                  <div style={{ fontSize:13, fontWeight:900, color: temReg?cor:isHoje?'#333':'#ccc' }}>
                    {temReg ? `${Math.floor(minsD/60)}h` : '--'}
                  </div>
                  {temReg && <div style={{ fontSize:9, color:'#aaa' }}>{minsD%60}min</div>}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Progresso do patamar atual */}
      <div className="panel" style={{ marginBottom:16, padding:'20px 22px', borderTop:`3px solid ${cor}` }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14, flexWrap:'wrap', gap:8 }}>
          <div>
            <div style={{ fontSize:13, fontWeight:900, color:'#111' }}>Patamar {patamarIdx+1} — {PATAMARES_NOMES[patamarIdx]}</div>
            <div style={{ fontSize:12, color:'#868686', marginTop:2 }}>
              {feitas.length}/10 missões concluídas · {pendentes.length} pendente{pendentes.length!==1?'s':''}
            </div>
          </div>
          <div style={{ textAlign:'center', background:`${cor}12`, border:`1px solid ${cor}30`, borderRadius:12, padding:'8px 16px' }}>
            <div style={{ fontSize:20, fontWeight:900, color:cor }}>{feitas.length}/10</div>
            <div style={{ fontSize:9, color:'#868686', fontWeight:700 }}>FEITAS</div>
          </div>
        </div>

        {/* Barra do patamar */}
        <div style={{ marginBottom:14 }}>
          <div style={{ height:8, background:'#f0f0f0', borderRadius:99, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${(feitas.length/10)*100}%`, background:cor, borderRadius:99, transition:'width 0.6s' }}/>
          </div>
        </div>

        {/* Pendências resumidas */}
        {pendentes.slice(0,4).map(m => {
          const atr = ATRIBUTOS[m.tipo]
          return (
            <div key={m.id} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', borderRadius:8, background:'#f8f8f8', border:'1px solid #f0f0f0', marginBottom:6 }}>
              <div style={{ width:8, height:8, borderRadius:'50%', background:atr.cor, flexShrink:0 }}/>
              <span style={{ fontSize:12, color:'#555', flex:1 }}>{m.desc}</span>
              <span style={{ fontSize:9, fontWeight:700, color:atr.cor, background:atr.bg, borderRadius:20, padding:'1px 7px', flexShrink:0 }}>{atr.label}</span>
            </div>
          )
        })}
        {pendentes.length > 4 && (
          <div style={{ fontSize:11, color:'#aaa', textAlign:'center', padding:'4px 0' }}>
            + {pendentes.length-4} missões pendentes
          </div>
        )}
        <button onClick={() => navigate('/niveis')} style={{ width:'100%', marginTop:8, padding:'9px', background:'none', border:`1px solid ${cor}40`, borderRadius:8, color:cor, fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
          Ver todas as missões →
        </button>
      </div>

      {/* Histórico de tempo por patamar */}
      {Object.keys(distribuicaoPat).length > 0 && (
        <div className="panel" style={{ padding:'20px 22px' }}>
          <div style={{ fontSize:12, fontWeight:700, color:'#555', letterSpacing:1, marginBottom:14 }}>
            TEMPO POR PATAMAR
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {Object.entries(distribuicaoPat).map(([p, mins]) => {
              const pi  = parseInt(p)
              const pct = Math.round((mins / totalMinsAll) * 100)
              return (
                <div key={p}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontSize:12, color:'#555' }}>{PATAMARES_NOMES[pi] || `Patamar ${pi+1}`}</span>
                    <span style={{ fontSize:12, fontWeight:700, color:PATAMARES_CORES[pi] }}>{fmtH(mins)}</span>
                  </div>
                  <div style={{ height:5, background:'#f0f0f0', borderRadius:99, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${pct}%`, background:PATAMARES_CORES[pi], borderRadius:99 }}/>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
