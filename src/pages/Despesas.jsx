import React, { useState, useMemo } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { format } from 'date-fns'
import FilterBar from '../components/FilterBar'
import { getBankColor } from '../utils/bankColors'

export default function Despesas() {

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
  const now = new Date()
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
  const [filters, setFilters] = useState({ month: defaultMonth, type: 'Despesa', bank: 'Todos', sort: 'date-desc', dateFrom: '', dateTo: '' })

  const filtered = useMemo(() => {
    let list = transactions.filter(t => {
      const d = t.date instanceof Date ? t.date : new Date(t.date)
      const m = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
      const mOk = filters.month ? m === filters.month : true
      const fromOk = filters.dateFrom ? d >= new Date(filters.dateFrom) : true
      const toOk   = filters.dateTo   ? d <= new Date(filters.dateTo + 'T23:59:59') : true
      return mOk && fromOk && toOk && (t.type === 'Despesa' || t.type === 'Custo') &&
        (filters.bank === 'Todos' || t.bank === filters.bank) &&
        (activeBanks.length === 0 || activeBanks.includes(t.bank))
    })
    return [...list].sort((a, b) => {
      const da = a.date instanceof Date ? a.date : new Date(a.date)
      const db = b.date instanceof Date ? b.date : new Date(b.date)
      if (filters.sort === 'date-desc')  return db - da
      if (filters.sort === 'date-asc')   return da - db
      if (filters.sort === 'value-desc') return parseFloat(b.value) - parseFloat(a.value)
      if (filters.sort === 'value-asc')  return parseFloat(a.value) - parseFloat(b.value)
      return 0
    })
  }, [transactions, filters])

  const total = useMemo(() => filtered.reduce((s, t) => s + (parseFloat(t.value) || 0), 0), [filtered])

  if (loading) return <div className="page" style={{ color: '#fff' }}>Carregando...</div>

  return (
    <div className="page">
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ color: '#fff', fontWeight: 900, fontSize: 26, marginBottom: 4 }}>Despesas</h1>
        <div style={{ fontSize: 13, color: '#868686' }}>Despesas e custos registrados</div>
      </div>

      <div className="panel" style={{ marginBottom: 18, padding: '20px 24px', borderTop: '3px solid #ff0000', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1 }}>TOTAL DO PERÍODO</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#ff0000', marginTop: 4 }}>
            R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div style={{ fontSize: 13, color: '#868686' }}>{filtered.length} registro{filtered.length !== 1 ? 's' : ''}</div>
      </div>

      <div className="panel">
        <FilterBar filters={{ ...filters, type: 'Todos' }} onChange={f => setFilters({ ...f, type: filters.type })} count={filtered.length} />
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>Nenhuma despesa encontrada.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            {filtered.map((t) => {
              const d = t.date instanceof Date ? t.date : new Date(t.date)
              const bankColor = getBankColor(t.bank)
              const isCusto = t.type === 'Custo'
              return (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, border: '1px solid #f0f0f0', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 16, fontWeight: 900, color: '#ff0000' }}>−</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 17, fontWeight: 900, color: '#111' }}>
                        R$ {parseFloat(t.value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                      <span style={{ color: '#aaa', fontSize: 12 }}>{format(d, 'dd/MM/yyyy')}</span>
                      <span className={`type-tag type-${t.type}`} style={{ fontSize: 11 }}>{t.type}</span>
                    </div>
                    {t.descricao && <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>{t.descricao}</div>}
                    <div style={{ marginTop: 6 }}>
                      <span style={{ background: bankColor, color: '#fff', borderRadius: 30, padding: '3px 10px', fontWeight: 700, fontSize: 11 }}>{t.bank}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
