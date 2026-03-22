import React, { useState, useMemo } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { format } from 'date-fns'
import FilterBar from '../components/FilterBar'
import { getBankColor } from '../utils/bankColors'

// Bank colors loaded dynamically

function getSign(type) {
  if (type === 'Receitas') return { symbol: '+', color: '#1d8306' }
  if (type === 'Despesa')  return { symbol: '−', color: '#ff0000' }
  return null
}

const editSelectStyle = {
  background: '#1e1e1e', border: '1px solid #333', borderRadius: 8,
  padding: '8px 28px 8px 10px', fontSize: 13, fontWeight: 600,
  fontFamily: 'inherit', color: '#ccc', cursor: 'pointer',
  appearance: 'none', WebkitAppearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath fill='%23888' d='M5 6L0 0h10z'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center', backgroundSize: '10px',
}

export default function Movimentacoes() {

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
  const { transactions, loading, editTransaction, deleteTransaction } = useTransactions()
  const now = new Date()
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
  const [filters, setFilters] = useState({ month: defaultMonth, type: 'Todos', bank: 'Todos', sort: 'date-desc', dateFrom: '', dateTo: '' })
  const [editingId, setEditingId]         = useState(null)
  const [editData, setEditData]           = useState({})
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const [selected, setSelected]           = useState(new Set())

  const filtered = useMemo(() => {
    let list = transactions.filter(t => {
      const d = t.date instanceof Date ? t.date : new Date(t.date)
      const monthStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
      const monthOk  = filters.month ? monthStr === filters.month : true
      const fromOk   = filters.dateFrom ? d >= new Date(filters.dateFrom) : true
      const toOk     = filters.dateTo   ? d <= new Date(filters.dateTo + 'T23:59:59') : true
      return monthOk && fromOk && toOk &&
        (filters.bank === 'Todos' || t.bank === filters.bank) &&
        (activeBanks.length === 0 || activeBanks.includes(t.bank)) &&
        (filters.type === 'Todos' || t.type === filters.type)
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

  const saldo    = useMemo(() => filtered.reduce((acc,t) => { const v=parseFloat(t.value)||0; return t.type==='Receitas'?acc+v:acc-v }, 0), [filtered])
  const saldoSel = useMemo(() => filtered.filter(t=>selected.has(t.id)).reduce((acc,t) => { const v=parseFloat(t.value)||0; return t.type==='Receitas'?acc+v:acc-v }, 0), [filtered, selected])

  function toggleSelect(id) { setSelected(prev => { const n=new Set(prev); n.has(id)?n.delete(id):n.add(id); return n }) }
  function toggleAll() { setSelected(selected.size===filtered.length?new Set():new Set(filtered.map(t=>t.id))) }

  function startEdit(t) {
    setEditingId(t.id)
    setEditData({ bank: t.bank, type: t.type, value: t.value, descricao: t.descricao||'', date: format(t.date instanceof Date?t.date:new Date(t.date),'yyyy-MM-dd') })
  }
  async function saveEdit(id) {
    await editTransaction(id, { ...editData, value: parseFloat(String(editData.value).replace(',','.')), sign: editData.type==='Receitas'?'+':'-', descricao: editData.descricao||null })
    setEditingId(null)
  }
  async function bulkDelete() { for (const id of selected) await deleteTransaction(id); setSelected(new Set()); setConfirmBulkDelete(false) }

  function openCalendar(t) {
    const d = t.date instanceof Date ? t.date : new Date(t.date)
    const ds = format(d,'yyyyMMdd'), de = format(new Date(d.getTime()+86400000),'yyyyMMdd')
    const title = encodeURIComponent(`${t.type}: R$ ${parseFloat(t.value).toLocaleString('pt-BR',{minimumFractionDigits:2})} — ${t.bank}`)
    window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${ds}/${de}`, '_blank')
  }

  if (loading) return <div className="page" style={{ color: '#fff' }}>Carregando...</div>

  return (
    <div className="page">
      <h1 style={{ color: '#fff', fontWeight: 900, fontSize: 26, marginBottom: 16 }}>Movimentações</h1>

      <FilterBar filters={filters} onChange={setFilters} count={filtered.length} transactions={transactions}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
          {selected.size > 0 && (
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 10, color: '#868686', fontWeight: 700, letterSpacing: 1 }}>SELECIONADOS ({selected.size})</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: saldoSel>=0?'#1d8306':'#ff0000', whiteSpace: 'nowrap' }}>
                R$ {saldoSel.toLocaleString('pt-BR',{minimumFractionDigits:2})}
              </div>
            </div>
          )}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 10, color: '#868686', fontWeight: 700, letterSpacing: 1 }}>SALDO DO PERÍODO</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: saldo>=0?'#1d8306':'#ff0000', whiteSpace: 'nowrap' }}>
              R$ {saldo.toLocaleString('pt-BR',{minimumFractionDigits:2})}
            </div>
          </div>
        </div>
      </FilterBar>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', marginBottom:12, padding:'10px 16px', background:'#1a1a1a', borderRadius:10, border:'1px solid #2a2a2a' }}>
          <span style={{ fontSize:13, color:'#ccc', fontWeight:600 }}>{selected.size} selecionado{selected.size>1?'s':''}</span>
          <button onClick={() => filtered.filter(t=>selected.has(t.id)).forEach(t => openCalendar(t))}
            style={{ background:'#f5f5f5', border:'1px solid #ddd', borderRadius:8, padding:'7px 14px', cursor:'pointer', fontWeight:700, fontSize:13, color:'#333', transition:'all 0.15s' }}>
            Enviar para Agenda
          </button>
          <button onClick={() => setConfirmBulkDelete(true)}
            style={{ background:'#fff0f0', border:'1px solid #ffcccc', borderRadius:8, padding:'7px 14px', cursor:'pointer', fontWeight:700, fontSize:13, color:'#ff0000', transition:'all 0.15s' }}>
            Apagar {selected.size > 1 ? `${selected.size} registros` : 'registro'}
          </button>
          <button onClick={() => setSelected(new Set())}
            style={{ background:'none', border:'1px solid #333', borderRadius:8, padding:'7px 12px', cursor:'pointer', fontSize:12, color:'#868686' }}>Limpar</button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="panel" style={{ textAlign:'center', padding:60, color:'#999' }}>Nenhuma movimentação encontrada.</div>
      ) : (
        <div className="panel" style={{ padding:0, overflow:'hidden' }}>

          {/* Desktop header — hidden on mobile */}
          <div className="mov-header" style={{ display:'grid', gridTemplateColumns:'36px 18px 1fr auto auto', gap:12, padding:'10px 20px', borderBottom:'1.5px solid #f0f0f0', background:'#fafafa' }}>
            <input type="checkbox" checked={selected.size===filtered.length&&filtered.length>0} onChange={toggleAll}
              style={{ width:16, height:16, cursor:'pointer', accentColor:'#1d8306' }} />
            <span />
            <span style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1 }}>MOVIMENTAÇÃO</span>
            <span style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1 }}>BANCO / TIPO</span>
            <span style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1 }}>AÇÕES</span>
          </div>

          {filtered.map((t, i) => {
            const d = t.date instanceof Date ? t.date : new Date(t.date)
            const isEditing = editingId === t.id
            const sign = getSign(t.type)
            const bankColor = getBankColor(t.bank)
            const isSel = selected.has(t.id)

            return (
              <div key={t.id} style={{ borderBottom: i < filtered.length-1 ? '1px solid #f0f0f0' : 'none', background: isSel ? '#f8fffe' : 'transparent', transition:'background 0.1s' }}>
                {isEditing ? (
                  <div style={{ display:'flex', flexWrap:'wrap', gap:8, padding:'14px 16px', alignItems:'center' }}>
                    <select value={editData.bank} onChange={e => setEditData(p=>({...p,bank:e.target.value}))}
                      style={{ ...editSelectStyle, background: getBankColor(editData.bank), color:'#fff' }}>
                      {(() => { try { return JSON.parse(localStorage.getItem('userBanks')||'[]') } catch(e){ return [] } })().map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
                    </select>
                    <select value={editData.type} onChange={e => setEditData(p=>({...p,type:e.target.value}))} style={editSelectStyle}>
                      {['Receitas','Investimento','Custo','Despesa'].map(tp => <option key={tp}>{tp}</option>)}
                    </select>
                    <input type="number" value={editData.value} onChange={e => setEditData(p=>({...p,value:e.target.value}))}
                      className="input-field" style={{ width:100, fontSize:14 }} />
                    <input type="date" value={editData.date} onChange={e => setEditData(p=>({...p,date:e.target.value}))}
                      className="input-field" style={{ width:140, fontSize:14 }} />
                    <input type="text" placeholder="Descrição" value={editData.descricao} onChange={e => setEditData(p=>({...p,descricao:e.target.value}))}
                      className="input-field" style={{ flex:1, minWidth:120, fontSize:13 }} />
                    <button className="btn btn-green" style={{ padding:'8px 16px', fontSize:13 }} onClick={() => saveEdit(t.id)}>Salvar</button>
                    <button className="btn btn-dark"  style={{ padding:'8px 16px', fontSize:13 }} onClick={() => setEditingId(null)}>Cancelar</button>
                  </div>
                ) : (
                  /* ── Card layout: works for both desktop and mobile ── */
                  <div style={{ padding:'14px 16px' }}>
                    <div style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
                      {/* Checkbox */}
                      <input type="checkbox" checked={isSel} onChange={() => toggleSelect(t.id)}
                        style={{ width:16, height:16, cursor:'pointer', accentColor:'#1d8306', flexShrink:0, marginTop:3 }} />

                      {/* Sign */}
                      <span style={{ fontSize:16, fontWeight:900, color:sign?.color||'transparent', flexShrink:0, width:14, textAlign:'center', marginTop:1 }}>
                        {sign?.symbol||'\u00A0'}
                      </span>

                      {/* Main content */}
                      <div style={{ flex:1, minWidth:0 }}>
                        {/* Row 1: value + date */}
                        <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
                          <span style={{ fontSize:16, fontWeight:900, color:'#111', whiteSpace:'nowrap' }}>
                            R$ {parseFloat(t.value).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                          </span>
                          <span style={{ color:'#aaa', fontSize:12, whiteSpace:'nowrap' }}>{format(d,'dd/MM/yyyy')}</span>
                        </div>
                        {/* Row 2: description */}
                        {t.descricao && <div style={{ fontSize:12, color:'#999', marginTop:2 }}>{t.descricao}</div>}
                        {/* Row 3: tags + actions */}
                        <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:8, flexWrap:'wrap' }}>
                          <span style={{ background:bankColor, color:'#fff', borderRadius:30, padding:'3px 10px', fontWeight:700, fontSize:11, whiteSpace:'nowrap' }}>{t.bank}</span>
                          <span className={`type-tag type-${t.type}`} style={{ fontSize:11 }}>{t.type}</span>
                          <div style={{ marginLeft:'auto', display:'flex', gap:5 }}>
                            <button onClick={() => openCalendar(t)} title="Google Agenda"
                              style={{ background:'#f5f5f5', border:'1px solid #ddd', borderRadius:7, padding:'4px 8px', cursor:'pointer', display:'flex', alignItems:'center', transition:'all 0.15s' }}>
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                              </svg>
                            </button>
                            <button onClick={() => startEdit(t)}
                              style={{ background:'#f0f0f0', border:'none', borderRadius:7, padding:'4px 10px', cursor:'pointer', fontWeight:700, fontSize:11, color:'#555', transition:'all 0.15s' }}>
                              Editar
                            </button>
                            <button onClick={() => setConfirmDelete(t.id)}
                              style={{ background:'#fff0f0', border:'none', borderRadius:7, padding:'4px 10px', cursor:'pointer', fontWeight:700, fontSize:11, color:'#ff0000', transition:'all 0.15s' }}>
                              Apagar
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {confirmDelete && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
          <div style={{ background:'#fff', borderRadius:16, padding:32, maxWidth:340, width:'90%', textAlign:'center' }}>
            <div style={{ fontWeight:900, fontSize:18, marginBottom:8, color:'#111' }}>Apagar movimentação?</div>
            <div style={{ color:'#666', fontSize:14, marginBottom:22 }}>Esta ação não pode ser desfeita.</div>
            <div style={{ display:'flex', gap:10, justifyContent:'center' }}>
              <button className="btn" style={{ background:'#f0f0f0', color:'#333', padding:'10px 22px' }} onClick={() => setConfirmDelete(null)}>Cancelar</button>
              <button className="btn" style={{ background:'#ff0000', color:'#fff', padding:'10px 22px' }} onClick={async()=>{await deleteTransaction(confirmDelete);setConfirmDelete(null)}}>Apagar</button>
            </div>
          </div>
        </div>
      )}
      {confirmBulkDelete && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
          <div style={{ background:'#fff', borderRadius:16, padding:32, maxWidth:360, width:'90%', textAlign:'center' }}>
            <div style={{ fontWeight:900, fontSize:18, marginBottom:8, color:'#111' }}>Apagar {selected.size} registro{selected.size>1?'s':''}?</div>
            <div style={{ color:'#666', fontSize:14, marginBottom:22 }}>Esta ação não pode ser desfeita.</div>
            <div style={{ display:'flex', gap:10, justifyContent:'center' }}>
              <button className="btn" style={{ background:'#f0f0f0', color:'#333', padding:'10px 22px' }} onClick={() => setConfirmBulkDelete(false)}>Cancelar</button>
              <button className="btn" style={{ background:'#ff0000', color:'#fff', padding:'10px 22px' }} onClick={bulkDelete}>Apagar todos</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
