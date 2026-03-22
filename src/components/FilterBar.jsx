import React, { useState, useMemo } from 'react'

const ctrlStyle = {
  background: '#1e1e1e',
  border: '1px solid #333',
  borderRadius: 8,
  padding: '9px 12px',
  fontSize: 13,
  fontWeight: 600,
  fontFamily: 'inherit',
  color: '#ccc',
  cursor: 'pointer',
  height: 38,
  boxSizing: 'border-box',
  whiteSpace: 'nowrap',
}
const selectCtrlStyle = {
  ...ctrlStyle,
  appearance: 'none',
  WebkitAppearance: 'none',
  paddingRight: 28,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath fill='%23888' d='M5 6L0 0h10z'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 8px center',
  backgroundSize: '10px',
  backgroundColor: '#1e1e1e',
}

export default function FilterBar({ filters, onChange, count, children, transactions = [] }) {
  // Combina bancos do localStorage + bancos que aparecem nas transações
  const allBanks = useMemo(() => {
    const fromStorage = (() => {
      try { return JSON.parse(localStorage.getItem('userBanks') || '[]').map(b => b.name) } catch(e) { return [] }
    })()
    const fromTx = [...new Set(transactions.map(t => t.bank).filter(Boolean))]
    const merged = [...new Set([...fromStorage, ...fromTx])]
    return merged.sort()
  }, [transactions])
  const [showDate, setShowDate] = useState(false)
  const hasActive = filters.type !== 'Todos' || filters.bank !== 'Todos' || filters.dateFrom || filters.dateTo || filters.month

  return (
    <div style={{ marginBottom: 12 }}>
      {/* Row 1 — filtros principais, quebram linha no mobile */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        <input
          type="month"
          value={filters.month}
          onChange={e => onChange({ ...filters, month: e.target.value, dateFrom: '', dateTo: '' })}
          style={{ ...ctrlStyle, colorScheme: 'dark' }}
        />
        <select value={filters.type} onChange={e => onChange({ ...filters, type: e.target.value })} style={selectCtrlStyle}>
          {['Todos','Receitas','Investimento','Custo','Despesa'].map(t =>
            <option key={t} value={t}>{t === 'Todos' ? 'Categoria' : t}</option>)}
        </select>
        <select value={filters.bank} onChange={e => onChange({ ...filters, bank: e.target.value })} style={selectCtrlStyle}>
          <option value="Todos">Banco</option>
          {allBanks.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={filters.sort} onChange={e => onChange({ ...filters, sort: e.target.value })} style={selectCtrlStyle}>
          <option value="date-desc">Data ↓ recente</option>
          <option value="date-asc">Data ↑ antigo</option>
          <option value="value-desc">Valor ↓ maior</option>
          <option value="value-asc">Valor ↑ menor</option>
        </select>
        <button onClick={() => setShowDate(p => !p)} style={{
          ...ctrlStyle,
          background: (filters.dateFrom || filters.dateTo) ? '#1d830615' : '#1e1e1e',
          border: (filters.dateFrom || filters.dateTo) ? '1px solid #1d8306' : '1px solid #333',
          color: (filters.dateFrom || filters.dateTo) ? '#1d8306' : '#868686',
        }}>
          Período
        </button>
        {hasActive && (
          <button onClick={() => { onChange({ month: '', type: 'Todos', bank: 'Todos', sort: 'date-desc', dateFrom: '', dateTo: '' }); setShowDate(false) }}
            style={{ ...ctrlStyle, color: '#ff0000', border: '1px solid #ffcccc', background: '#fff0f0' }}>
            Limpar
          </button>
        )}
      </div>

      {/* Row 2 — período exato */}
      {showDate && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: '10px 14px', background: '#1a1a1a', borderRadius: 10, border: '1px solid #2a2a2a', marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: '#868686', fontWeight: 600 }}>De:</span>
          <input type="date" value={filters.dateFrom} onChange={e => onChange({ ...filters, dateFrom: e.target.value, month: '' })}
            style={{ ...ctrlStyle, colorScheme: 'dark' }} />
          <span style={{ fontSize: 12, color: '#555' }}>até</span>
          <input type="date" value={filters.dateTo} onChange={e => onChange({ ...filters, dateTo: e.target.value, month: '' })}
            style={{ ...ctrlStyle, colorScheme: 'dark' }} />
        </div>
      )}

      {/* Row 3 — count + saldo (saldo vai à direita) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ fontSize: 12, color: '#868686' }}>
          {count} registro{count !== 1 ? 's' : ''}
        </div>
        {children}
      </div>
    </div>
  )
}
