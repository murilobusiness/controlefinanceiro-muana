import React, { useState, useMemo } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'
import FilterBar from '../components/FilterBar'
import { auth } from '../firebase'
import { getBankColor } from '../utils/bankColors'

// Bank colors loaded dynamically

function getSign(type) {
  if (type === 'Receitas') return { symbol: '+', color: '#1d8306' }
  if (type === 'Despesa')  return { symbol: '−', color: '#ff0000' }
  return null
}

export default function Extrato() {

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
  const [filters, setFilters] = useState({ month: defaultMonth, type: 'Todos', bank: 'Todos', sort: 'date-desc', dateFrom: '', dateTo: '' })
  const [selected, setSelected] = useState(new Set())

  const filtered = useMemo(() => {
    let list = transactions.filter(t => {
      const d = t.date instanceof Date ? t.date : new Date(t.date)
      const m = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
      const mOk   = filters.month ? m === filters.month : true
      const fromOk = filters.dateFrom ? d >= new Date(filters.dateFrom) : true
      const toOk   = filters.dateTo   ? d <= new Date(filters.dateTo + 'T23:59:59') : true
      return mOk && fromOk && toOk &&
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

  async function exportPDF() {
    const { jsPDF } = window.jspdf || {}
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
    script.onload = () => {
      const { jsPDF } = window.jspdf
      const doc = new jsPDF()
      const user = auth.currentUser
      const fmt = v => `R$ ${parseFloat(v).toLocaleString('pt-BR',{minimumFractionDigits:2})}`
      const today = new Date().toLocaleDateString('pt-BR')
      doc.setFontSize(18); doc.setFont('helvetica','bold')
      doc.text('Extrato Bancário', 20, 20)
      doc.setFontSize(11); doc.setFont('helvetica','normal')
      doc.text(`${user?.displayName||'Usuário'} · ${today}`, 20, 30)
      let y = 45
      const receitas = filtered.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      const saidas   = filtered.filter(t=>t.type!=='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
      doc.setFontSize(12); doc.setFont('helvetica','bold')
      doc.text('Resumo do período', 20, y); y+=8
      doc.setFontSize(10); doc.setFont('helvetica','normal')
      doc.text('Entradas: ' + fmt(receitas), 20, y); y+=6
      doc.text('Saídas: '  + fmt(saidas), 20, y); y+=12
      doc.setFontSize(12); doc.setFont('helvetica','bold')
      doc.text('Movimentações', 20, y); y+=8
      doc.setFontSize(9); doc.setFont('helvetica','normal')
      filtered.forEach(t => {
        const d = t.date instanceof Date ? t.date : new Date(t.date)
        const line = `${d.toLocaleDateString('pt-BR')}  ${t.bank}  ${t.type}  ${fmt(t.value)}  ${t.descricao||''}`
        doc.text(line.slice(0,95), 20, y); y+=6
        if(y>270){doc.addPage();y=20}
      })
      doc.save(`extrato_${filters.month||'periodo'}.pdf`)
    }
    document.head.appendChild(script)
  }

  function exportXLS() {
    const data = filtered.map(t => ({
      'Data': format(t.date instanceof Date?t.date:new Date(t.date),'dd/MM/yyyy'),
      'Banco': t.bank, 'Tipo': t.type, 'Valor (R$)': t.value, 'Descrição': t.descricao||'',
    }))
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Extrato')
    XLSX.writeFile(wb, `extrato_${filters.month||'periodo'}.xlsx`)
  }

  return (
    <div className="page">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12, marginBottom:16 }}>
        <h1 style={{ color:'#fff', fontWeight:900, fontSize:26 }}>Extrato Bancário</h1>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-green btn-registrar" onClick={exportXLS} style={{ fontSize:14, padding:'10px 20px' }}>↓ Exportar XLS</button>
          <button className="btn btn-registrar" onClick={exportPDF} style={{ fontSize:14, padding:'10px 20px', background:'#c60d45', color:'#fff', border:'none', borderRadius:10, cursor:'pointer', fontFamily:'inherit', fontWeight:700 }}>↓ Exportar PDF</button>
        </div>
      </div>

      <div className="panel">
        <FilterBar filters={filters} onChange={setFilters} count={filtered.length} transactions={transactions}>
          <div style={{ display:'flex', gap:16, flexWrap:'wrap', alignItems:'flex-end', justifyContent:'flex-end' }}>
            {selected.size > 0 && (
              <div style={{ textAlign:'right' }}>
                <div style={{ fontSize:10, color:'#868686', fontWeight:700, letterSpacing:1 }}>SELECIONADOS ({selected.size})</div>
                <div style={{ fontSize:16, fontWeight:900, color:saldoSel>=0?'#1d8306':'#ff0000', whiteSpace:'nowrap' }}>
                  R$ {saldoSel.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                </div>
              </div>
            )}
            <div style={{ textAlign:'right' }}>
              <div style={{ fontSize:10, color:'#868686', fontWeight:700, letterSpacing:1 }}>SALDO DO PERÍODO</div>
              <div style={{ fontSize:18, fontWeight:900, color:'#ff0000', whiteSpace:'nowrap' }}>
                R$ {saldo.toLocaleString('pt-BR',{minimumFractionDigits:2})}
              </div>
            </div>
          </div>
        </FilterBar>

        {loading ? (
          <div style={{ textAlign:'center', color:'#666', padding:40 }}>Carregando...</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign:'center', color:'#999', padding:40 }}>Nenhuma movimentação encontrada.</div>
        ) : (
          <div style={{ border:'1.5px solid #eee', borderRadius:10, overflow:'hidden' }}>
            {/* Desktop header */}
            <div className="mov-header" style={{ display:'grid', gridTemplateColumns:'36px 18px 1fr auto auto', gap:12, padding:'10px 16px', borderBottom:'1.5px solid #f0f0f0', background:'#fafafa' }}>
              <input type="checkbox" checked={selected.size===filtered.length&&filtered.length>0} onChange={toggleAll}
                style={{ width:16, height:16, cursor:'pointer', accentColor:'#1d8306' }} />
              <span />
              <span style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1 }}>MOVIMENTAÇÃO</span>
              <span style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1 }}>BANCO</span>
              <span style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1 }}>CATEGORIA</span>
            </div>

            {filtered.map((t, i) => {
              const d = t.date instanceof Date ? t.date : new Date(t.date)
              const sign = getSign(t.type)
              const bankColor = getBankColor(t.bank)
              const isSel = selected.has(t.id)
              return (
                <div key={t.id} style={{ borderBottom: i<filtered.length-1?'1px solid #f0f0f0':'none', background: isSel?'#f8fffe':'transparent', transition:'background 0.1s' }}>
                  <div style={{ padding:'12px 16px' }}>
                    <div style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
                      <input type="checkbox" checked={isSel} onChange={() => toggleSelect(t.id)}
                        style={{ width:16, height:16, cursor:'pointer', accentColor:'#1d8306', flexShrink:0, marginTop:3 }} />
                      <span style={{ fontSize:15, fontWeight:900, color:sign?.color||'transparent', flexShrink:0, width:14, textAlign:'center', marginTop:1 }}>
                        {sign?.symbol||'\u00A0'}
                      </span>
                      <div style={{ flex:1, minWidth:0 }}>
                        {/* Value + date */}
                        <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                          <span style={{ fontSize:16, fontWeight:900, color:'#111', whiteSpace:'nowrap' }}>
                            R$ {parseFloat(t.value).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                          </span>
                          <span style={{ color:'#aaa', fontSize:12, whiteSpace:'nowrap' }}>{format(d,'dd/MM/yyyy')}</span>
                        </div>
                        {t.descricao && <div style={{ fontSize:12, color:'#999', marginTop:2 }}>{t.descricao}</div>}
                        {/* Tags */}
                        <div style={{ display:'flex', gap:6, marginTop:8, flexWrap:'wrap', alignItems:'center' }}>
                          <span style={{ background:bankColor, color:'#fff', borderRadius:30, padding:'3px 10px', fontWeight:700, fontSize:11, whiteSpace:'nowrap' }}>
                            {t.bank === 'Bradesco' ? 'Banco Bradesco S.A.' : t.bank}
                          </span>
                          <span className={`type-tag type-${t.type}`} style={{ fontSize:11 }}>{t.type}</span>
                        </div>
                      </div>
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
