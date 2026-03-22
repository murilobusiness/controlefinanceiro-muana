import React, { useState, useEffect, useMemo } from 'react'

const ACOES = [
  { ticker:'PETR4.SA', display:'PETR4', nome:'Petrobras',         setor:'Energia'       },
  { ticker:'VALE3.SA', display:'VALE3', nome:'Vale',              setor:'Mineração'     },
  { ticker:'ITUB4.SA', display:'ITUB4', nome:'Itaú Unibanco',     setor:'Financeiro'    },
  { ticker:'BBDC4.SA', display:'BBDC4', nome:'Bradesco',          setor:'Financeiro'    },
  { ticker:'ABEV3.SA', display:'ABEV3', nome:'Ambev',             setor:'Consumo'       },
  { ticker:'WEGE3.SA', display:'WEGE3', nome:'WEG',               setor:'Industrial'    },
  { ticker:'RENT3.SA', display:'RENT3', nome:'Localiza',          setor:'Serviços'      },
  { ticker:'BBAS3.SA', display:'BBAS3', nome:'Banco do Brasil',   setor:'Financeiro'    },
  { ticker:'ELET3.SA', display:'ELET3', nome:'Eletrobras',        setor:'Energia'       },
  { ticker:'SUZB3.SA', display:'SUZB3', nome:'Suzano',            setor:'Papel/Celulose'},
  { ticker:'EMBR3.SA', display:'EMBR3', nome:'Embraer',           setor:'Aeronáutico'   },
  { ticker:'JBSS3.SA', display:'JBSS3', nome:'JBS',               setor:'Alimentos'     },
  { ticker:'TOTS3.SA', display:'TOTS3', nome:'Totvs',             setor:'Tecnologia'    },
  { ticker:'LREN3.SA', display:'LREN3', nome:'Lojas Renner',      setor:'Varejo'        },
  { ticker:'MGLU3.SA', display:'MGLU3', nome:'Magazine Luiza',    setor:'Varejo'        },
  { ticker:'RDOR3.SA', display:'RDOR3', nome:'Rede D\'Or',        setor:'Saúde'         },
  { ticker:'HAPV3.SA', display:'HAPV3', nome:'Hapvida',           setor:'Saúde'         },
  { ticker:'CSAN3.SA', display:'CSAN3', nome:'Cosan',             setor:'Energia'       },
  { ticker:'CPLE6.SA', display:'CPLE6', nome:'Copel',             setor:'Energia'       },
  { ticker:'RAIZ4.SA', display:'RAIZ4', nome:'Raízen',            setor:'Energia'       },
]

const SETORES = ['Todos', ...new Set(ACOES.map(a => a.setor))]

// Fetch via Yahoo Finance (no token needed)
async function fetchQuotes(tickers) {
  try {
    const symbols = tickers.join(',')
    const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbols}&fields=regularMarketPrice,regularMarketChange,regularMarketChangePercent,regularMarketDayHigh,regularMarketDayLow,regularMarketVolume,regularMarketPreviousClose,shortName`
    const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`)
    if (!res.ok) throw new Error('fetch failed')
    const data = await res.json()
    const result = {}
    ;(data?.quoteResponse?.result || []).forEach(q => { result[q.symbol] = q })
    return result
  } catch(e) {
    // fallback: try brapi
    try {
      const list = tickers.map(t => t.replace('.SA','')).join(',')
      const res2 = await fetch(`https://brapi.dev/api/quote/${list}`)
      if (!res2.ok) throw new Error()
      const data2 = await res2.json()
      const result2 = {}
      ;(data2.results || []).forEach(q => {
        result2[q.symbol + '.SA'] = {
          symbol: q.symbol + '.SA',
          regularMarketPrice: q.regularMarketPrice,
          regularMarketChange: q.regularMarketChange,
          regularMarketChangePercent: q.regularMarketChangePercent,
          regularMarketDayHigh: q.regularMarketDayHigh,
          regularMarketDayLow: q.regularMarketDayLow,
          regularMarketVolume: q.regularMarketVolume,
          regularMarketPreviousClose: q.regularMarketPreviousClose,
        }
      })
      return result2
    } catch(e2) { return {} }
  }
}

function Var({ v }) {
  if (v == null) return <span style={{ color:'#aaa', fontSize:12 }}>--</span>
  const pos = v >= 0
  return (
    <span style={{ color:pos?'#1d8306':'#ff0000', fontWeight:700, fontSize:13 }}>
      {pos?'▲':'▼'} {Math.abs(v).toFixed(2)}%
    </span>
  )
}

export default function Acoes() {
  const [quotes, setQuotes]       = useState({})
  const [loading, setLoading]     = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [setor, setSetor]         = useState('Todos')
  const [busca, setBusca]         = useState('')
  const [ordenar, setOrdenar]     = useState('ticker')
  const [watchlist, setWatchlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('watchlist_acoes') || '[]') } catch(e) { return [] }
  })

  async function load() {
    setLoading(true)
    const tickers = ACOES.map(a => a.ticker)
    const data = await fetchQuotes(tickers)
    setQuotes(data)
    setLastUpdate(new Date())
    setLoading(false)
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 5 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  function toggleWatch(ticker) {
    const next = watchlist.includes(ticker)
      ? watchlist.filter(t => t !== ticker)
      : [...watchlist, ticker]
    setWatchlist(next)
    localStorage.setItem('watchlist_acoes', JSON.stringify(next))
  }

  const filtered = useMemo(() => {
    let list = ACOES.filter(a => {
      const ms = setor === 'Todos' || a.setor === setor
      const mb = !busca || a.display.toLowerCase().includes(busca.toLowerCase()) || a.nome.toLowerCase().includes(busca.toLowerCase())
      return ms && mb
    })
    return list.sort((a, b) => {
      const qa = quotes[a.ticker], qb = quotes[b.ticker]
      if (ordenar === 'alta')  return ((qb?.regularMarketChangePercent||0) - (qa?.regularMarketChangePercent||0))
      if (ordenar === 'baixa') return ((qa?.regularMarketChangePercent||0) - (qb?.regularMarketChangePercent||0))
      if (ordenar === 'preco') return ((qb?.regularMarketPrice||0) - (qa?.regularMarketPrice||0))
      return a.display.localeCompare(b.display)
    })
  }, [quotes, setor, busca, ordenar])

  const fmt = v => v != null ? `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '--'
  const fmtVol = v => v != null ? (v >= 1e6 ? `${(v/1e6).toFixed(1)}M` : `${(v/1e3).toFixed(0)}K`) : '--'
  const hasData = Object.keys(quotes).length > 0

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12, marginBottom:20 }}>
        <div>
          <h1 style={{ color:'#fff', fontWeight:900, fontSize:26, marginBottom:4 }}>Ações — B3</h1>
          <div style={{ fontSize:13, color:'#868686' }}>
            Cotações das principais empresas do Brasil
            {lastUpdate && <span style={{ marginLeft:8, color:'#555' }}>· {lastUpdate.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</span>}
          </div>
        </div>
        <button onClick={load} disabled={loading} style={{ padding:'10px 18px', background:'#1d8306', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit', opacity:loading?0.7:1 }}>
          {loading ? 'Carregando...' : '↺ Atualizar'}
        </button>
      </div>

      {/* Watchlist */}
      {watchlist.length > 0 && (
        <div className="panel" style={{ marginBottom:16, padding:'16px 20px' }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:12 }}>WATCHLIST ★</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(130px, 1fr))', gap:8 }}>
            {ACOES.filter(a => watchlist.includes(a.ticker)).map(a => {
              const q = quotes[a.ticker]
              const pos = (q?.regularMarketChangePercent||0) >= 0
              return (
                <div key={a.ticker} style={{ padding:'10px 12px', borderRadius:10, border:`1.5px solid ${pos?'#c8e8c0':'#ffc8c8'}`, background:pos?'#f0faf0':'#fff5f5' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontWeight:900, fontSize:13, color:'#111' }}>{a.display}</span>
                    <button onClick={() => toggleWatch(a.ticker)} style={{ background:'none',border:'none',cursor:'pointer',fontSize:14,color:'#ffd800',padding:0 }}>★</button>
                  </div>
                  <div style={{ fontSize:16, fontWeight:900, color:'#111' }}>{fmt(q?.regularMarketPrice)}</div>
                  <Var v={q?.regularMarketChangePercent} />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="panel" style={{ marginBottom:16, padding:'12px 16px' }}>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
          <input type="text" placeholder="Buscar ação..." value={busca} onChange={e => setBusca(e.target.value)}
            style={{ padding:'9px 14px', border:'1.5px solid #e0e0e0', borderRadius:8, fontSize:13, fontFamily:'inherit', outline:'none', flex:1, minWidth:140 }} />
          <select value={setor} onChange={e => setSetor(e.target.value)}
            style={{ padding:'9px 12px', border:'1.5px solid #e0e0e0', borderRadius:8, fontSize:13, fontFamily:'inherit', outline:'none', background:'#fff', cursor:'pointer' }}>
            {SETORES.map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={ordenar} onChange={e => setOrdenar(e.target.value)}
            style={{ padding:'9px 12px', border:'1.5px solid #e0e0e0', borderRadius:8, fontSize:13, fontFamily:'inherit', outline:'none', background:'#fff', cursor:'pointer' }}>
            <option value="ticker">A-Z</option>
            <option value="alta">Maior alta</option>
            <option value="baixa">Maior baixa</option>
            <option value="preco">Maior preço</option>
          </select>
        </div>
      </div>

      {/* Tabela */}
      <div className="panel" style={{ padding:0, overflow:'hidden' }}>
        {/* Header */}
        <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr 1fr 32px', gap:8, padding:'10px 16px', borderBottom:'1.5px solid #f0f0f0', background:'#fafafa' }}>
          {['AÇÃO','PREÇO','VARIAÇÃO','MÍN / MÁX DIA','VOLUME',''].map((h,i) => (
            <span key={i} style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:0.5 }}>{h}</span>
          ))}
        </div>

        {/* Loading skeleton */}
        {loading && !hasData && (
          <div style={{ padding:40, textAlign:'center', color:'#aaa', fontSize:13 }}>
            Carregando cotações da B3...
          </div>
        )}

        {/* Rows */}
        {filtered.map((a, idx) => {
          const q   = quotes[a.ticker]
          const pos = (q?.regularMarketChangePercent||0) >= 0

          return (
            <div key={a.ticker} style={{
              display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr 1fr 32px',
              gap:8, padding:'12px 16px', alignItems:'center',
              borderBottom: idx < filtered.length-1 ? '1px solid #f0f0f0' : 'none',
              background: watchlist.includes(a.ticker) ? '#fffef5' : 'transparent',
            }}>
              {/* Ação */}
              <div style={{ display:'flex', alignItems:'center', gap:10, minWidth:0 }}>
                <div style={{ width:38, height:38, borderRadius:10, background:pos?'#e8f5e2':'#fff5f5', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, fontWeight:900, fontSize:11, color:pos?'#1d8306':'#ff0000', border:`1px solid ${pos?'#c8e8c0':'#ffc8c8'}` }}>
                  {a.display.slice(0,4)}
                </div>
                <div style={{ minWidth:0 }}>
                  <div style={{ fontWeight:900, fontSize:14, color:'#111' }}>{a.display}</div>
                  <div style={{ fontSize:11, color:'#868686', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.nome}</div>
                  <div style={{ fontSize:10, color:'#aaa' }}>{a.setor}</div>
                </div>
              </div>

              {/* Preço */}
              <div>
                <div style={{ fontWeight:900, fontSize:15, color:'#111' }}>
                  {q?.regularMarketPrice != null
                    ? `R$ ${q.regularMarketPrice.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}`
                    : <span style={{ color:'#ccc' }}>--</span>}
                </div>
                {q?.regularMarketPreviousClose != null && (
                  <div style={{ fontSize:11, color:'#aaa' }}>Fech.: R$ {q.regularMarketPreviousClose.toFixed(2)}</div>
                )}
              </div>

              {/* Variação */}
              <div>
                <Var v={q?.regularMarketChangePercent} />
                {q?.regularMarketChange != null && (
                  <div style={{ fontSize:11, color:'#aaa' }}>
                    {q.regularMarketChange>=0?'+':''}R$ {q.regularMarketChange.toFixed(2)}
                  </div>
                )}
              </div>

              {/* Mín/Máx */}
              <div style={{ fontSize:12 }}>
                {q?.regularMarketDayHigh != null ? (
                  <>
                    <div style={{ color:'#1d8306' }}>▲ R$ {q.regularMarketDayHigh.toFixed(2)}</div>
                    <div style={{ color:'#ff6b35' }}>▼ R$ {q.regularMarketDayLow.toFixed(2)}</div>
                  </>
                ) : <span style={{ color:'#ccc' }}>--</span>}
              </div>

              {/* Volume */}
              <div style={{ fontSize:12, color:'#868686' }}>
                {fmtVol(q?.regularMarketVolume)}
              </div>

              {/* Watchlist */}
              <button onClick={() => toggleWatch(a.ticker)}
                style={{ background:'none',border:'none',cursor:'pointer',fontSize:16,color:watchlist.includes(a.ticker)?'#ffd800':'#ddd',padding:0,transition:'color 0.15s' }}>
                {watchlist.includes(a.ticker)?'★':'☆'}
              </button>
            </div>
          )
        })}
      </div>

      <div style={{ textAlign:'center', fontSize:11, color:'#555', marginTop:12 }}>
        Dados via Yahoo Finance · Atualiza a cada 5 min · Não constitui recomendação de investimento
      </div>
    </div>
  )
}
