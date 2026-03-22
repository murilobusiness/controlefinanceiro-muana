import React, { useState, useMemo } from 'react'
import { useTransactions } from '../hooks/useTransactions'

export default function Analisar() {

  // Only show transactions from banks the user has added
  const [activeBanks, setActiveBanks] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('userBanks') || '[]').map(b => b.name) }
    catch(e) { return [] }
  })
  React.useEffect(() => {
    function onStorage() {
      try { setActiveBanks(JSON.parse(localStorage.getItem('userBanks') || '[]').map(b => b.name)) }
      catch(e) { setActiveBanks([]) }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  const { transactions, loading } = useTransactions()
  const [monthFilter, setMonthFilter] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  const filtered = useMemo(() => transactions.filter(t => {
    const d = t.date instanceof Date ? t.date : new Date(t.date)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === monthFilter
  }), [transactions, monthFilter])

  const stats = useMemo(() => {
    let receitas = 0, despesas = 0, investimentos = 0, custos = 0
    filtered.forEach(t => {
      const v = parseFloat(t.value) || 0
      if (t.type === 'Receitas') receitas += v
      else if (t.type === 'Despesa') despesas += v
      else if (t.type === 'Investimento') investimentos += v
      else if (t.type === 'Custo') custos += v
    })
    const totalGastos = despesas + custos
    const saldo = receitas - totalGastos - investimentos
    const taxaInv = receitas > 0 ? (investimentos / receitas) * 100 : 0
    const taxaGastos = receitas > 0 ? (totalGastos / receitas) * 100 : 0
    const score = calcScore(receitas, totalGastos, investimentos, taxaInv, taxaGastos)
    return { receitas, despesas, investimentos, custos, totalGastos, saldo, taxaInv, taxaGastos, score }
  }, [filtered])

  if (loading) return <div className="page" style={{ color: '#fff' }}>Carregando...</div>

  const { receitas, despesas, investimentos, custos, saldo, taxaInv, taxaGastos, score } = stats
  const labelScore = score.value === 0 ? 'Nenhum' : score.value <= 50 ? 'Ruim' : score.value <= 70 ? 'Moderado' : score.value <= 90 ? 'Bom' : 'Ótimo'

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontWeight: 900, fontSize: 26, color: 'var(--page-title)' }}>Análise Financeira</h1>
        <input type="month" value={monthFilter} onChange={e => setMonthFilter(e.target.value)}
          style={{ background: '#1e1e1e', border: '1px solid #333', borderRadius: 8, padding: '9px 14px', color: '#ccc', fontSize: 14, fontWeight: 700, fontFamily: 'inherit', colorScheme: 'dark' }} />
      </div>

      {/* Score */}
      <div className="panel" style={{ marginBottom: 18, padding: '28px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 32, flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'center', minWidth: 80 }}>
            <div style={{ fontSize: 56, fontWeight: 900, color: '#1d8306', lineHeight: 1 }}>{score.value}</div>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#1d8306', marginTop: 4 }}>{labelScore}</div>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 12, color: '#868686', fontWeight: 600, marginBottom: 8 }}>SCORE DE SAÚDE FINANCEIRA</div>
            <div style={{ background: '#e8e8e8', borderRadius: 30, height: 10, overflow: 'hidden', marginBottom: 6 }}>
              <div style={{ width: `${score.value}%`, height: '100%', background: '#1d8306', borderRadius: 30, transition: 'width 0.8s ease' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#aaa' }}>
              <span>Nenhum</span><span>Ruim</span><span>Moderado</span><span>Bom</span><span>Ótimo</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 13, color: '#555' }}>{score.message}</div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 12 }} className="kpi-grid">
        <KPI label="Receitas"      value={receitas}      color="#1d8306" icon="↑" />
        <KPI label="Despesas"      value={despesas}      color="#ff0000" icon="↓" />
        <KPI label="Investimentos" value={investimentos}  color="#145c04" icon="↑" />
        <KPI label="Custos"        value={custos}         color="#b07d00" icon="↓" />
      </div>
      {/* Saldo Final — destaque full width */}
      <div className="panel" style={{
        marginBottom: 18,
        padding: '16px 24px',
        background: saldo < 0 ? '#ff0000' : '#fff',
        borderTop: `3px solid ${saldo >= 0 ? '#1d8306' : '#ff0000'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
      }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: saldo < 0 ? 'rgba(255,255,255,0.7)' : '#868686' }}>SALDO FINAL DO MÊS</span>
        <span style={{ fontSize: 24, fontWeight: 900, color: saldo < 0 ? '#fff' : '#1d8306' }}>
          {saldo < 0 ? `- R$ ${Math.abs(saldo).toLocaleString('pt-BR',{minimumFractionDigits:2})}` : `R$ ${saldo.toLocaleString('pt-BR',{minimumFractionDigits:2})}`}
        </span>
      </div>

      {/* Você está assim */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-label">Você está assim</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <SitCard title="Entradas"       value={receitas}           color="#1d8306" desc={receitas > 0 ? `R$ ${receitas.toLocaleString('pt-BR',{minimumFractionDigits:2})} recebidos` : 'Nenhuma receita ainda'} />
          <SitCard title="Gastos totais"  value={despesas + custos}  color={taxaGastos > 70 ? '#c60d45' : taxaGastos > 50 ? '#b07d00' : '#1d8306'} desc={`${taxaGastos.toFixed(1)}% da sua renda`} />
          <SitCard title="Investimentos"  value={investimentos}       color="#145c04" desc={taxaInv >= 20 ? `${taxaInv.toFixed(1)}% da renda — ótimo!` : `${taxaInv.toFixed(1)}% da renda — meta: 20%`} />
          <SitCard title="Saldo disponível" value={saldo}            color={saldo >= 0 ? '#1d8306' : '#c60d45'} desc={saldo >= 0 ? 'Você está no positivo' : 'Gastos acima da renda'} />
        </div>
      </div>

      {/* Sua mentalidade nesse mês */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-label">Sua mentalidade nesse mês</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <InsightCard color={taxaInv >= 20 ? '#1d8306' : taxaInv >= 10 ? '#b07d00' : '#c60d45'}
            title={`Taxa de investimento: ${taxaInv.toFixed(1)}%`}
            text={taxaInv >= 20 ? 'Você está investindo acima de 20% da sua renda.' : taxaInv >= 10 ? 'Progresso bom. Tente chegar a 20% da renda.' : 'Você está investindo pouco. Meta recomendada: 20% da renda.'} />
          <InsightCard color={taxaGastos <= 50 ? '#1d8306' : taxaGastos <= 70 ? '#b07d00' : '#c60d45'}
            title={`Taxa de gastos: ${taxaGastos.toFixed(1)}%`}
            text={taxaGastos <= 50 ? 'Ótimo controle. Gastos abaixo de 50% da renda.' : taxaGastos <= 70 ? 'Atenção: gastos entre 50% e 70% da renda.' : 'Gastos acima de 70% da renda. Revise com urgência.'} />
          <InsightCard color={saldo >= 0 ? '#1d8306' : '#c60d45'}
            title={`Saldo do mês: R$ ${saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            text={saldo >= 0 ? 'Suas receitas cobrem todos os seus gastos.' : 'Você está gastando mais do que ganhando este mês.'} />
        </div>
      </div>

      {/* Melhor rotina */}
      <div className="panel">
        <div className="panel-label">Melhor rotina para se organizar financeiramente</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {getSugestoes(stats).map((s, i) => (
            <div key={i} style={{ padding: '12px 16px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#111', marginBottom: 3 }}>{s.titulo}</div>
              <div style={{ fontSize: 13, color: '#555' }}>{s.texto}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function KPI({ label, value, color, icon }) {
  return (
    <div className="panel" style={{ textAlign: 'center', padding: '16px 10px' }}>
      <div style={{ fontSize: 20, fontWeight: 900, color, marginBottom: 4 }}>{icon}</div>
      <div style={{ fontSize: 11, color: '#868686', fontWeight: 700, marginBottom: 4, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 900, color }}>R$ {Math.abs(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
    </div>
  )
}

function SitCard({ title, value, color, desc }) {
  return (
    <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid #e8e8e8', background: '#fafafa' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#868686', marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: 18, fontWeight: 900, color, marginBottom: 4 }}>R$ {Math.abs(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
      <div style={{ fontSize: 12, color: '#777' }}>{desc}</div>
    </div>
  )
}

function InsightCard({ color, title, text }) {
  return (
    <div style={{ padding: '12px 16px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff' }}>
      <div style={{ fontWeight: 700, fontSize: 14, color, marginBottom: 3 }}>{title}</div>
      <div style={{ fontSize: 13, color: '#555' }}>{text}</div>
    </div>
  )
}

function getSugestoes({ taxaInv, taxaGastos, saldo, investimentos }) {
  const s = []
  s.push({ titulo: 'Registre tudo diariamente', texto: 'Anote cada gasto assim que acontece. Pequenos valores somam muito ao final do mês.' })
  if (taxaInv < 20) s.push({ titulo: 'Pague-se primeiro', texto: `Separe ao menos 20% da renda para investimentos ao receber. Você investiu ${taxaInv.toFixed(1)}%.` })
  if (taxaGastos > 50) s.push({ titulo: 'Revise seus gastos fixos', texto: 'Liste todas as despesas e identifique o que pode ser cortado ou negociado.' })
  if (saldo < 0) s.push({ titulo: 'Crie uma reserva de emergência', texto: 'Estabilize as contas antes de qualquer outro objetivo. Evite gastos não essenciais.' })
  if (investimentos === 0) s.push({ titulo: 'Comece a investir agora', texto: 'Mesmo valores pequenos fazem diferença. Tesouro Direto ou CDB com liquidez diária são bons começos.' })
  s.push({ titulo: 'Revise mensalmente', texto: 'Uma revisão de 15 minutos por mês é suficiente para manter o controle.' })
  return s
}

function calcScore(receitas, gastos, investimentos, taxaInv, taxaGastos) {
  if (receitas === 0) return { value: 0, message: 'Registre suas receitas e gastos para ver sua análise.' }
  let score = 50
  if (taxaInv >= 20) score += 25; else if (taxaInv >= 10) score += 10; else score -= 10
  if (taxaGastos <= 50) score += 25; else if (taxaGastos <= 70) score += 5; else score -= 20
  if (receitas - gastos - investimentos >= 0) score += 10; else score -= 15
  score = Math.max(0, Math.min(100, score))
  const msg = score === 0 ? 'Registre movimentações para ver sua análise.' : score <= 50 ? 'Controle precisa de atenção.' : score <= 70 ? 'Você está no caminho certo.' : score <= 90 ? 'Bom trabalho! Continue assim.' : 'Excelente controle financeiro!'
  return { value: score, message: msg }
}
