import React, { useState } from 'react'

const PRESET_BANKS = [
  { name: 'Bradesco',        color: '#c60d45' },
  { name: 'Nubank',          color: '#820ad1' },
  { name: 'Inter',           color: '#ff6200' },
  { name: 'Itaú',            color: '#e05500' },
  { name: 'C6 Bank',         color: '#1a1a1a' },
  { name: 'Banco do Brasil', color: '#f9c300' },
  { name: 'Sicoob',          color: '#006341' },
  { name: 'BTG Pactual',     color: '#002060' },
  { name: 'Caixa Econômica', color: '#0070af' },
]

function textColor(hex) {
  const r = parseInt(hex.slice(1,3),16)
  const g = parseInt(hex.slice(3,5),16)
  const b = parseInt(hex.slice(5,7),16)
  return (0.299*r + 0.587*g + 0.114*b)/255 > 0.55 ? '#111' : '#fff'
}

export default function BankSelector({ selected, onChange, userBanks, onUserBanksChange }) {
  const [page, setPage]             = useState(0)
  const [showModal, setShowModal]   = useState(false)
  const [newName, setNewName]       = useState('')
  const [newColor, setNewColor]     = useState('#1d8306')
  const [search, setSearch]         = useState('')

  const perPage = 4
  // Always show exactly 4 slots per page: banks + add button fills remaining
  // The add button only appears on the last page in the next available slot
  const totalBanks = userBanks.length
  const totalPages = Math.max(1, Math.ceil((totalBanks + 1) / perPage))

  // Build the 4 slots for current page
  const slots = Array.from({ length: perPage }, (_, i) => {
    const bankIdx = page * perPage + i
    if (bankIdx < totalBanks) return { type: 'bank', bank: userBanks[bankIdx] }
    if (bankIdx === totalBanks) return { type: 'add' }
    return { type: 'empty' }
  })

  function addBank(name, color) {
    if (!name.trim()) return
    if (userBanks.find(b => b.name.toLowerCase() === name.trim().toLowerCase())) {
      setShowModal(false); return
    }
    const updated = [...userBanks, { name: name.trim(), color }]
    onUserBanksChange(updated)
    window.dispatchEvent(new Event('storage'))
    // Go to page where new bank is
    const newBankPage = Math.floor(updated.length - 1 / perPage)
    setPage(Math.floor((updated.length - 1) / perPage))
    onChange(name.trim())
    setShowModal(false); setNewName(''); setNewColor('#1d8306'); setSearch('')
  }

  function removeBank(name) {
    const updated = userBanks.filter(b => b.name !== name)
    onUserBanksChange(updated)
    window.dispatchEvent(new Event('storage'))
    if (selected === name) onChange(null)
    const maxPage = Math.max(0, Math.ceil((updated.length + 1) / perPage) - 1)
    if (page > maxPage) setPage(maxPage)
  }

  const filteredPresets = PRESET_BANKS.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) &&
    !userBanks.find(ub => ub.name.toLowerCase() === b.name.toLowerCase())
  )

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>

      {/* 2×2 grid — always 4 slots */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gap: 8,
        flex: 1,
        alignSelf: 'stretch',
      }}>
        {slots.map((slot, i) => {

          /* ── BANK CARD ── */
          if (slot.type === 'bank') {
            const b   = slot.bank
            const sel = selected === b.name
            const tc  = textColor(b.color)
            return (
              <div key={b.name} style={{ position: 'relative' }}>
                <div
                  onClick={() => onChange(sel ? null : b.name)}
                  style={{
                    width: '100%', height: '100%', minHeight: 90,
                    background: b.color,
                    borderRadius: 14,
                    cursor: 'pointer',
                    border: `3px solid ${sel ? '#fff' : 'transparent'}`,
                    opacity: selected && !sel ? 0.45 : 1,
                    transition: 'all 0.15s',
                    transform: sel ? 'scale(1.03)' : 'scale(1)',
                    boxShadow: sel ? `0 6px 24px ${b.color}60` : '0 2px 8px rgba(0,0,0,0.2)',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: `${tc}88` }} />
                  <div style={{ color: tc, fontWeight: 800, fontSize: 15, textAlign: 'center', padding: '0 8px' }}>
                    {b.name}
                  </div>
                  {sel && <div style={{ fontSize: 11, color: tc, opacity: 0.8 }}>✓</div>}
                </div>
                {/* Remove × */}
                <button
                  onClick={e => { e.stopPropagation(); removeBank(b.name) }}
                  style={{
                    position: 'absolute', top: 6, right: 6,
                    background: 'rgba(0,0,0,0.3)', border: 'none', borderRadius: '50%',
                    width: 20, height: 20, cursor: 'pointer', color: '#fff',
                    fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    lineHeight: 1, transition: 'background 0.15s',
                  }}
                >×</button>
              </div>
            )
          }

          /* ── ADD BUTTON ── */
          if (slot.type === 'add') {
            return (
              <div
                key="add"
                onClick={() => setShowModal(true)}
                style={{
                  width: '100%', height: '100%', minHeight: 90,
                  background: '#f0f0f0',
                  borderRadius: 14,
                  border: '2.5px dashed #ccc',
                  cursor: 'pointer',
                  display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', gap: 6,
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontSize: 28, color: '#bbb', lineHeight: 1, fontWeight: 300 }}>+</div>
                <div style={{ color: '#aaa', fontWeight: 700, fontSize: 12 }}>Adicionar banco</div>
              </div>
            )
          }

          /* ── EMPTY SLOT ── */
          return (
            <div key={`empty-${i}`} style={{
              width: '100%', height: '100%', minHeight: 90,
              background: 'transparent',
              borderRadius: 14,
            }} />
          )
        })}
      </div>

      {/* Arrow — only show if more than 1 page */}
      {totalPages > 1 && (
        <div className="bank-arrows" style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            style={{
              background: 'none', border: 'none', width: 24, height: 24,
              cursor: page === 0 ? 'not-allowed' : 'pointer',
              color: page === 0 ? '#444' : '#fff',
              fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s', padding: 0,
            }}
          >‹</button>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            style={{
              background: 'none', border: 'none', width: 24, height: 24,
              cursor: page === totalPages - 1 ? 'not-allowed' : 'pointer',
              color: page === totalPages - 1 ? '#444' : '#fff',
              fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s', padding: 0,
            }}
          >›</button>

        </div>
      )}

      {/* ── MODAL ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 400 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontWeight: 900, fontSize: 18, color: '#111', margin: 0 }}>Adicionar banco</h3>
              <button onClick={() => { setShowModal(false); setSearch(''); setNewName('') }}
                style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#555' }}>×</button>
            </div>

            {/* Search */}
            <div style={{ fontSize: 11, fontWeight: 700, color: '#868686', letterSpacing: 1, marginBottom: 8 }}>SELECIONAR</div>
            <input type="text" placeholder="Pesquisar banco..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e0e0e0', borderRadius: 10, fontSize: 14, fontFamily: 'inherit', outline: 'none', marginBottom: 12, boxSizing: 'border-box' }} />

            {/* Preset list */}
            <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
              {filteredPresets.map(b => (
                <div key={b.name} onClick={() => addBank(b.name, b.color)}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 10, cursor: 'pointer', border: '1px solid #f0f0f0', transition: 'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f5f5f5'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: b.color, flexShrink: 0 }} />
                  <span style={{ fontWeight: 700, fontSize: 14, color: '#111' }}>{b.name}</span>
                </div>
              ))}
              {filteredPresets.length === 0 && (
                <div style={{ color: '#aaa', fontSize: 13, textAlign: 'center', padding: '8px 0' }}>
                  {search ? 'Não encontrado' : 'Todos os bancos já adicionados'}
                </div>
              )}
            </div>

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ flex: 1, height: 1, background: '#eee' }} />
              <span style={{ fontSize: 12, color: '#aaa' }}>ou adicionar manualmente</span>
              <div style={{ flex: 1, height: 1, background: '#eee' }} />
            </div>

            {/* Custom */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
              <input type="text" placeholder="Nome do banco" value={newName} onChange={e => setNewName(e.target.value)}
                style={{ flex: 1, padding: '10px 14px', border: '1.5px solid #e0e0e0', borderRadius: 10, fontSize: 14, fontFamily: 'inherit', outline: 'none' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, color: '#868686' }}>Cor:</span>
                <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)}
                  style={{ width: 36, height: 36, border: 'none', borderRadius: 8, cursor: 'pointer', padding: 2 }} />
              </div>
            </div>

            {/* Preview */}
            {newName.trim() && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
                <div style={{ background: newColor, borderRadius: 12, padding: '14px 32px', textAlign: 'center' }}>
                  <div style={{ color: textColor(newColor), fontWeight: 800, fontSize: 15 }}>{newName}</div>
                </div>
              </div>
            )}

            <button onClick={() => addBank(newName, newColor)} disabled={!newName.trim()}
              style={{
                width: '100%', padding: '13px', border: 'none', borderRadius: 12, fontFamily: 'inherit',
                background: newName.trim() ? '#1d8306' : '#f0f0f0',
                color: newName.trim() ? '#fff' : '#aaa',
                fontSize: 15, fontWeight: 700,
                cursor: newName.trim() ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
              }}>
              Adicionar banco
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
