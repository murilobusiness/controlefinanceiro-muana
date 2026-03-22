import React, { useMemo, useState } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const fmtV = v => {
  if (!v && v !== 0) return 'R$ 0'
  const abs = Math.abs(v)
  if (abs >= 1000000) return `R$ ${(abs/1000000).toFixed(1)}M`
  if (abs >= 1000) return `R$ ${(abs/1000).toFixed(1)}K`
  return `R$ ${Math.round(abs)}`
}
const fmtFull = v => `R$ ${(v||0).toLocaleString('pt-BR', { minimumFractionDigits:2 })}`

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'#fff', border:'1px solid #eee', borderRadius:10, padding:'10px 14px', boxShadow:'0 4px 16px rgba(0,0,0,0.1)', fontSize:12 }}>
      <div style={{ fontWeight:700, color:'#868686', marginBottom:6 }}>{label}</div>
      {payload.map((p,i) => (
        <div key={i} style={{ color:p.fill||p.color, fontWeight:700, marginBottom:2 }}>
          {p.name}: {fmtV(p.value)}
        </div>
      ))}
    </div>
  )
}

function RingCard({ label, value, color }) {
  const isEmpty = !value || value === 0
  const display = isEmpty ? 'R$ 0' : fmtV(value)
  const r = 46, circ = 2 * Math.PI * r
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
      <div style={{ position:'relative', width:110, height:110 }}>
        <svg width="110" height="110" viewBox="0 0 110 110">
          <circle cx="55" cy="55" r={r} fill="none" stroke={isEmpty?'#f0f0f0':`${color}22`} strokeWidth="9"/>
          <circle cx="55" cy="55" r={r} fill="none" stroke={isEmpty?'#e0e0e0':color}
            strokeWidth="9" strokeDasharray={isEmpty?`0 ${circ}`:`${circ} 0`}
            strokeLinecap="round" transform="rotate(-90 55 55)"
            style={{ transition:'stroke-dasharray 0.6s ease' }}/>
        </svg>
        <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
          <span style={{ fontSize:isEmpty?12:14, fontWeight:900, color:isEmpty?'#ccc':'#111', lineHeight:1 }}>{display}</span>
        </div>
      </div>
      <span style={{ fontSize:12, fontWeight:700, color:isEmpty?'#ccc':'#555', textAlign:'center' }}>{label}</span>
    </div>
  )
}

function StatusFinanceiro({ receitas, despesas, custos, invest }) {
  const saidas    = despesas + custos + invest
  const saldo     = receitas - saidas
  const semDados  = receitas === 0 && saidas === 0

  // Calcula score 0–100
  let score = 0
  if (!semDados && receitas > 0) {
    const pctInvest   = invest / receitas * 100
    const pctDespCust = (despesas + custos) / receitas * 100
    const saldoPos    = saldo >= 0

    // Saldo positivo = até 30pts
    if (saldoPos) score += 30
    else score += Math.max(0, 30 + (saldo/receitas*30))

    // Investimento = até 25pts (ideal ≥ 10%)
    score += Math.min(25, pctInvest * 2.5)

    // Comprometimento = até 25pts (ideal ≤ 70%)
    if (pctDespCust <= 50) score += 25
    else if (pctDespCust <= 70) score += 18
    else if (pctDespCust <= 90) score += 8
    else score += 0

    // Tem todas as categorias registradas = até 20pts
    if (receitas > 0) score += 5
    if (despesas > 0 || custos > 0) score += 5
    if (invest > 0) score += 10
  }

  score = Math.min(100, Math.max(0, Math.round(score)))

  // Estado
  const estados = [
    { label:'Nenhum',   min:0,  max:19,  cor:'#555',    fundo:'#1a1a1a', msg:'Você ainda não tem dados suficientes para análise. Comece registrando suas movimentações diariamente. O controle começa com o primeiro passo.' },
    { label:'Ruim',     min:20, max:39,  cor:'#ff0000',  fundo:'#fff5f5', msg:'Suas saídas estão comprometendo seriamente sua saúde financeira. Você está gastando mais do que ganha ou não tem reserva. É hora de cortar gastos com urgência e criar um orçamento.' },
    { label:'Moderado', min:40, max:59,  cor:'#b07d00',  fundo:'#fffbf0', msg:'Você está no caminho certo, mas ainda há espaço para melhorar. Tente aumentar a diferença entre receitas e saídas, e comece a investir regularmente — mesmo que seja pouco.' },
    { label:'Bom',      min:60, max:79,  cor:'#0070af',  fundo:'#e0f0ff', msg:'Parabéns! Você tem controle sobre suas finanças. Suas receitas superam as saídas e você já investe. Agora é hora de aumentar o percentual de investimento e diversificar.' },
    { label:'Ótimo',    min:80, max:100, cor:'#1d8306',  fundo:'#e8f5e2', msg:'Excelente! Você é um exemplo de disciplina financeira. Investe consistentemente, controla os gastos e mantém saldo positivo. Continue assim e a liberdade financeira é questão de tempo.' },
  ]
  const estado = estados.find(e => score >= e.min && score <= e.max) || estados[0]

  const perfilTexto = semDados ? null
    : score >= 80 ? 'Você está agindo como um investidor disciplinado — pessoas assim constroem riqueza com consistência.'
    : score >= 60 ? 'Você está se comportando como alguém que entende o valor do dinheiro, mas ainda pode intensificar os investimentos.'
    : score >= 40 ? 'Você tem consciência financeira, mas ainda age como consumidor em alguns aspectos. Pequenos ajustes fazem grande diferença.'
    : score >= 20 ? 'Você está na fase de escassez financeira. A boa notícia: reconhecer isso é o primeiro passo para mudar.'
    : 'Registre suas movimentações para começar a entender seu perfil financeiro.'

  const fmtR = v => `R$ ${Math.round(v).toLocaleString('pt-BR')}`

  return (
    <div>
      {/* Barra de status */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8, flexWrap:'wrap', gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ fontSize:28, fontWeight:900, color:estado.cor }}>{score}</div>
            <div>
              <div style={{ fontSize:18, fontWeight:900, color:estado.cor }}>{estado.label}</div>
              <div style={{ fontSize:11, color:'#868686' }}>Score de saúde · /100</div>
            </div>
          </div>
          {/* Escala visual */}
          <div style={{ display:'flex', gap:4, alignItems:'center' }}>
            {estados.map((e,i) => (
              <div key={i} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
                <div style={{ width:32, height:10, borderRadius:99, background: score >= e.min ? e.cor : '#f0f0f0', transition:'background 0.4s' }}/>
                <span style={{ fontSize:9, color: score >= e.min ? e.cor : '#ccc', fontWeight:700 }}>{e.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ height:8, background:'#f0f0f0', borderRadius:99, overflow:'hidden' }}>
          <div style={{ height:'100%', width:`${score}%`, background:`linear-gradient(90deg, #ff0000, #b07d00, #0070af, #1d8306)`, borderRadius:99, transition:'width 0.8s ease' }}/>
        </div>
      </div>

      {/* Cards de valores */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(110px,1fr))', gap:10, marginBottom:16 }}>
        {[
          { label:'Receitas',      value:receitas, cor:'#1d8306', borda:'#c8e8c0', bg:'#f0faf0', sinal:'+' },
          { label:'Despesas',      value:despesas, cor:'#ff0000', borda:'#ffc8c8', bg:'#fff5f5', sinal:'-' },
          { label:'Custos',        value:custos,   cor:'#b07d00', borda:'#f0dca0', bg:'#fffbf0', sinal:'-' },
          { label:'Investimentos', value:invest,   cor:'#81bf65', borda:'#d0e8c0', bg:'#f5faf0', sinal:'↑' },
        ].map((m,i) => (
          <div key={i} style={{ padding:'10px 14px', borderRadius:10, border:`1.5px solid ${m.borda}`, background:m.bg }}>
            <div style={{ fontSize:10, color:'#868686', fontWeight:700, letterSpacing:0.5, marginBottom:4 }}>{m.label.toUpperCase()}</div>
            <div style={{ fontSize:15, fontWeight:900, color:m.cor }}>{m.sinal} {fmtR(m.value)}</div>
          </div>
        ))}
      </div>

      {/* Resultado final */}
      <div style={{ padding:'12px 16px', borderRadius:12, background: saldo>=0?'#f0faf0':'#fff5f5', border:`1.5px solid ${saldo>=0?'#c8e8c0':'#ffc8c8'}`, marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span style={{ fontSize:13, fontWeight:700, color:'#555' }}>Resultado do período</span>
        <span style={{ fontSize:18, fontWeight:900, color:saldo>=0?'#1d8306':'#ff0000' }}>
          {saldo>=0?'+':'-'} {fmtR(Math.abs(saldo))}
        </span>
      </div>

      {/* Mensagem do perfil */}
      <div style={{ padding:'14px 16px', borderRadius:12, background:estado.fundo, border:`1px solid ${estado.cor}30` }}>
        <div style={{ fontSize:12, color:estado.cor, fontWeight:700, marginBottom:6 }}>SEU PERFIL FINANCEIRO ATUAL</div>
        <div style={{ fontSize:13, color:'#444', lineHeight:1.6, marginBottom:perfilTexto?8:0 }}>{estado.msg}</div>
        {perfilTexto && <div style={{ fontSize:12, color:'#868686', fontStyle:'italic', lineHeight:1.5 }}>{perfilTexto}</div>}
      </div>
    </div>
  )
}

export default function Graficos() {
  const { transactions } = useTransactions()
  const [month, setMonth]       = useState(`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo]     = useState('')

  const filtered = useMemo(() => transactions.filter(t => {
    const d = t.date instanceof Date ? t.date : new Date(t.date)
    if (dateFrom && dateTo) return d >= new Date(dateFrom) && d <= new Date(dateTo+'T23:59:59')
    if (month) return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === month
    return true
  }), [transactions, month, dateFrom, dateTo])

  // ── Dados para gráfico de barras — receitas e saídas totais por dia ──
  const dadosDiarios = useMemo(() => {
    const map = {}
    filtered.forEach(t => {
      const d    = t.date instanceof Date ? t.date : new Date(t.date)
      const key  = format(d, 'dd/MM', { locale: ptBR })
      const ts   = d.getTime()
      if (!map[key]) map[key] = { dia: key, ts, Receitas: 0, Saídas: 0 }
      if (t.type === 'Receitas') map[key]['Receitas'] += parseFloat(t.value)||0
      else map[key]['Saídas'] += parseFloat(t.value)||0
    })
    return Object.values(map).sort((a,b) => a.ts - b.ts)
  }, [filtered])

  // Totais do período
  const totais = useMemo(() => {
    const receitas = filtered.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    const despesas = filtered.filter(t=>t.type==='Despesa').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    const custos   = filtered.filter(t=>t.type==='Custo').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    const invest   = filtered.filter(t=>t.type==='Investimento').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    return { receitas, despesas, custos, invest }
  }, [filtered])

  // Rings por categoria
  const ringData = useMemo(() => ({
    Receitas:    totais.receitas,
    Investimento:totais.invest,
    Custo:       totais.custos,
    Despesa:     totais.despesas,
  }), [totais])

  // Comparativo mensal
  const comparativo = useMemo(() => {
    const result = []
    for (let i = 5; i >= 0; i--) {
      const d   = new Date(); d.setDate(1); d.setMonth(d.getMonth()-i)
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
      const lbl = d.toLocaleString('pt-BR',{month:'short',year:'2-digit'})
      const mo  = transactions.filter(t => {
        const td = t.date instanceof Date ? t.date : new Date(t.date)
        return `${td.getFullYear()}-${String(td.getMonth()+1).padStart(2,'0')}` === key
      })
      const r = mo.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      const s = mo.filter(t=>t.type!=='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      result.push({ mes: lbl, Receitas: r, Saídas: s, saldo: r-s })
    }
    return result
  }, [transactions])

  return (
    <div className="page">
      <h1 style={{ color:'#fff', fontWeight:900, fontSize:26, marginBottom:16 }}>Gráficos</h1>

      {/* Filtro */}
      <div className="panel" style={{ marginBottom:20, padding:'16px 20px' }}>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
          <input type="month" value={month} onChange={e=>{setMonth(e.target.value);setDateFrom('');setDateTo('')}}
            style={{ padding:'9px 12px', border:'1.5px solid #e0e0e0', borderRadius:8, fontSize:13, fontFamily:'inherit', outline:'none', colorScheme:'light' }}/>
          <span style={{ fontSize:12, color:'#868686' }}>ou período:</span>
          <input type="date" value={dateFrom} onChange={e=>{setDateFrom(e.target.value);setMonth('')}}
            style={{ padding:'9px 12px', border:'1.5px solid #e0e0e0', borderRadius:8, fontSize:13, fontFamily:'inherit', outline:'none', colorScheme:'light' }}/>
          <span style={{ fontSize:12, color:'#555' }}>até</span>
          <input type="date" value={dateTo} onChange={e=>{setDateTo(e.target.value);setMonth('')}}
            style={{ padding:'9px 12px', border:'1.5px solid #e0e0e0', borderRadius:8, fontSize:13, fontFamily:'inherit', outline:'none', colorScheme:'light' }}/>
          {(dateFrom||dateTo) && (
            <button onClick={()=>{setDateFrom('');setDateTo('');setMonth(`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`)}}
              style={{ padding:'9px 14px', background:'#f5f5f5', border:'1px solid #e0e0e0', borderRadius:8, cursor:'pointer', fontSize:13, fontFamily:'inherit', color:'#555' }}>
              Mês atual
            </button>
          )}
        </div>
        <div style={{ fontSize:12, color:'#868686', marginTop:8 }}>{filtered.length} movimentações no período</div>
      </div>

      {/* ── GRÁFICO 1: Receitas por período ── */}
      <div className="panel" style={{ padding:'20px 24px', marginBottom:16 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4, flexWrap:'wrap', gap:8 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:900, color:'#111' }}>Receitas do período</div>
            <div style={{ fontSize:11, color:'#868686' }}>Total de todas as fontes por dia</div>
          </div>
          <div style={{ background:'#e8f5e2', border:'1px solid #c8e8c0', borderRadius:10, padding:'6px 14px', fontSize:14, fontWeight:900, color:'#1d8306' }}>
            + {fmtFull(totais.receitas)}
          </div>
        </div>
        {dadosDiarios.some(d => d.Receitas > 0) ? (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dadosDiarios} margin={{top:8,right:0,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="dia" tick={{fontSize:10}} tickLine={false} axisLine={false}/>
              <YAxis tickFormatter={fmtV} tick={{fontSize:10}} tickLine={false} axisLine={false} width={50}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Bar dataKey="Receitas" fill="#1d8306" radius={[6,6,0,0]} maxBarSize={36}/>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ textAlign:'center', color:'#bbb', padding:'40px 0', fontSize:13 }}>Nenhuma receita no período</div>
        )}
      </div>

      {/* ── GRÁFICO 2: Saídas por período ── */}
      <div className="panel" style={{ padding:'20px 24px', marginBottom:16 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4, flexWrap:'wrap', gap:8 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:900, color:'#111' }}>Saídas do período</div>
            <div style={{ fontSize:11, color:'#868686' }}>Despesas + custos + investimentos por dia</div>
          </div>
          <div style={{ background:'#fff5f5', border:'1px solid #ffc8c8', borderRadius:10, padding:'6px 14px', fontSize:14, fontWeight:900, color:'#ff0000' }}>
            - {fmtFull(totais.despesas + totais.custos + totais.invest)}
          </div>
        </div>
        {dadosDiarios.some(d => d['Saídas'] > 0) ? (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dadosDiarios} margin={{top:8,right:0,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="dia" tick={{fontSize:10}} tickLine={false} axisLine={false}/>
              <YAxis tickFormatter={fmtV} tick={{fontSize:10}} tickLine={false} axisLine={false} width={50}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Bar dataKey="Saídas" fill="#ff0000" radius={[6,6,0,0]} maxBarSize={36}/>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ textAlign:'center', color:'#bbb', padding:'40px 0', fontSize:13 }}>Nenhuma saída no período</div>
        )}
      </div>

      {/* ── GRÁFICO 3: Receitas vs Saídas (comparativo) ── */}
      <div className="panel" style={{ padding:'20px 24px', marginBottom:16 }}>
        <div style={{ fontSize:14, fontWeight:900, color:'#111', marginBottom:4 }}>Receitas vs Saídas — por dia</div>
        <div style={{ fontSize:11, color:'#868686', marginBottom:14 }}>Comparativo direto no período selecionado</div>
        {dadosDiarios.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dadosDiarios} margin={{top:8,right:0,left:0,bottom:0}} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="dia" tick={{fontSize:10}} tickLine={false} axisLine={false}/>
              <YAxis tickFormatter={fmtV} tick={{fontSize:10}} tickLine={false} axisLine={false} width={50}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{fontSize:12}}/>
              <Bar dataKey="Receitas" fill="#1d8306" radius={[4,4,0,0]} maxBarSize={24}/>
              <Bar dataKey="Saídas"   fill="#ff0000" radius={[4,4,0,0]} maxBarSize={24}/>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ textAlign:'center', color:'#bbb', padding:'40px 0', fontSize:13 }}>Sem dados no período</div>
        )}
      </div>

      {/* ── RINGS por categoria ── */}
      <div className="panel" style={{ padding:'20px 24px', marginBottom:16 }}>
        <div style={{ fontSize:12, fontWeight:700, color:'#868686', letterSpacing:1, textTransform:'uppercase', marginBottom:20 }}>Por categoria</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16 }} className="rings-grid">
          {[
            { label:'Receitas',      value:ringData.Receitas,     color:'#1d8306' },
            { label:'Despesas',      value:ringData.Despesa,      color:'#ff0000' },
            { label:'Custos',        value:ringData.Custo,        color:'#b07d00' },
            { label:'Investimentos', value:ringData.Investimento, color:'#81bf65' },
          ].map(r => <RingCard key={r.label} {...r}/>)}
        </div>
      </div>

      {/* ── COMPARATIVO MENSAL ── */}
      <div className="panel" style={{ padding:'20px 24px', marginBottom:16 }}>
        <div style={{ fontSize:12, fontWeight:700, color:'#868686', letterSpacing:1, textTransform:'uppercase', marginBottom:16 }}>Evolução mensal — últimos 6 meses</div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={comparativo} margin={{top:8,right:0,left:0,bottom:0}} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="mes" tick={{fontSize:11}} tickLine={false} axisLine={false}/>
            <YAxis tickFormatter={fmtV} tick={{fontSize:10}} tickLine={false} axisLine={false} width={50}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Legend wrapperStyle={{fontSize:12}}/>
            <Bar dataKey="Receitas" fill="#1d8306" radius={[4,4,0,0]} maxBarSize={28}/>
            <Bar dataKey="Saídas"   fill="#ff0000" radius={[4,4,0,0]} maxBarSize={28}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── STATUS FINANCEIRO ── */}
      <div className="panel" style={{ padding:'20px 24px' }}>
        <div style={{ fontSize:12, fontWeight:700, color:'#868686', letterSpacing:1, textTransform:'uppercase', marginBottom:18 }}>Status financeiro do período</div>
        <StatusFinanceiro
          receitas={totais.receitas}
          despesas={totais.despesas}
          custos={totais.custos}
          invest={totais.invest}
        />
      </div>
    </div>
  )
}
