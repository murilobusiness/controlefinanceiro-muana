import React, { useState, useMemo, useEffect } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { format } from 'date-fns'
import FilterBar from '../components/FilterBar'
import { getBankColor } from '../utils/bankColors'

const CDI = 0.105

const ALL_INVESTMENTS = [
  // Ordenado por rentabilidade
  { bank:'BTG Pactual',     name:'CDB BTG 120% CDI',        type:'CDB',      rate:CDI*1.20, desc:'120% CDI · 24 meses · FGC' },
  { bank:'BTG Pactual',     name:'LCI BTG 92% CDI',         type:'LCI',      rate:CDI*0.92, desc:'92% CDI · isento IR · 90 dias' },
  { bank:'BTG Pactual',     name:'LCA BTG 90% CDI',         type:'LCA',      rate:CDI*0.90, desc:'90% CDI · isento IR · 90 dias' },
  { bank:'Sicoob',          name:'CDB Sicoob 112% CDI',     type:'CDB',      rate:CDI*1.12, desc:'112% CDI · 24 meses · FGC' },
  { bank:'Sicoob',          name:'RDB Sicoob 108% CDI',     type:'RDB',      rate:CDI*1.08, desc:'108% CDI · vencimento fixo' },
  { bank:'Nubank',          name:'RDB Nubank 110% CDI',     type:'RDB',      rate:CDI*1.10, desc:'110% CDI · vencimento fixo · FGC' },
  { bank:'Inter',           name:'CDB Inter Plus 110% CDI', type:'CDB',      rate:CDI*1.10, desc:'110% CDI · 12 meses · FGC' },
  { bank:'C6 Bank',         name:'CDB C6 Bank 108% CDI',    type:'CDB',      rate:CDI*1.08, desc:'108% CDI · 12 meses · FGC' },
  { bank:'C6 Bank',         name:'LCI C6 Bank 92% CDI',     type:'LCI',      rate:CDI*0.92, desc:'92% CDI · isento IR · 180 dias' },
  { bank:'Nubank',          name:'CDB Nubank 100% CDI',     type:'CDB',      rate:CDI,      desc:'100% CDI · liquidez diária · FGC' },
  { bank:'Inter',           name:'CDB Inter 100% CDI',      type:'CDB',      rate:CDI,      desc:'100% CDI · liquidez diária · FGC' },
  { bank:'Inter',           name:'LCI Inter 88% CDI',       type:'LCI',      rate:CDI*0.88, desc:'88% CDI · isento IR · 90 dias' },
  { bank:'Bradesco',        name:'CDB Bradesco 100% CDI',   type:'CDB',      rate:CDI,      desc:'100% CDI · liquidez diária · FGC' },
  { bank:'Bradesco',        name:'LCI Bradesco 88% CDI',    type:'LCI',      rate:CDI*0.88, desc:'88% CDI · isento IR · 90 dias' },
  { bank:'Bradesco',        name:'LCA Bradesco 85% CDI',    type:'LCA',      rate:CDI*0.85, desc:'85% CDI · isento IR · 90 dias' },
  { bank:'Itaú',            name:'CDB Itaú 100% CDI',       type:'CDB',      rate:CDI,      desc:'100% CDI · liquidez diária · FGC' },
  { bank:'Itaú',            name:'LCI Itaú 85% CDI',        type:'LCI',      rate:CDI*0.85, desc:'85% CDI · isento IR · 90 dias' },
  { bank:'Banco do Brasil', name:'CDB BB 100% CDI',         type:'CDB',      rate:CDI,      desc:'100% CDI · liquidez diária · FGC' },
  { bank:'Banco do Brasil', name:'LCI BB 87% CDI',          type:'LCI',      rate:CDI*0.87, desc:'87% CDI · isento IR · 90 dias' },
  { bank:'Banco do Brasil', name:'LCA BB 85% CDI',          type:'LCA',      rate:CDI*0.85, desc:'85% CDI · isento IR · 90 dias' },
  { bank:'Caixa Econômica', name:'CDB Caixa 100% CDI',      type:'CDB',      rate:CDI,      desc:'100% CDI · liquidez diária · FGC' },
  { bank:'Caixa Econômica', name:'LCI Caixa 87% CDI',       type:'LCI',      rate:CDI*0.87, desc:'87% CDI · isento IR · 90 dias' },
  { bank:'Caixa Econômica', name:'Poupança Caixa',          type:'Poupança', rate:0.0637,   desc:'70% CDI · isento IR · sem prazo' },
  { bank:'Bradesco',        name:'Poupança Bradesco',       type:'Poupança', rate:0.0637,   desc:'70% CDI · isento IR · sem prazo' },
  { bank:'Geral',           name:'Tesouro Selic 2027',      type:'Tesouro',  rate:CDI*1.015,desc:'~101.5% CDI · liquidez diária' },
  { bank:'Geral',           name:'Tesouro IPCA+ 2029',      type:'Tesouro',  rate:0.067,    desc:'IPCA + 6.7% a.a.' },
  { bank:'Geral',           name:'Tesouro Prefixado 2027',  type:'Tesouro',  rate:0.1280,   desc:'12.80% a.a. fixo' },
]

const TYPE_COLORS = { CDB:'#1d8306', LCI:'#145c04', LCA:'#0f4402', RDB:'#820ad1', Poupança:'#0070af', Tesouro:'#b07d00' }
const TYPE_BG     = { CDB:'#e8f5e2', LCI:'#e0f0dc', LCA:'#d5e8d2', RDB:'#f0e8ff', Poupança:'#e0f0ff', Tesouro:'#fff8e1' }

function calcRendimento(p, rate, months) {
  const m = Math.pow(1+rate, 1/12)-1
  return p * Math.pow(1+m, months) - p
}
function calcDiario(p, rate) {
  return p * (Math.pow(1+rate, 1/365)-1)
}

export default function Investimentos() {
  const { transactions, loading, addTransaction } = useTransactions()
  const [tick, setTick] = React.useState(0)
  React.useEffect(() => {
    const t = setInterval(() => setTick(n => n+1), 60000)
    return () => clearInterval(t)
  }, [])
  const now = React.useMemo(() => new Date(), [tick])
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`

  const [filters, setFilters]     = useState({ month: defaultMonth, type:'Investimento', bank:'Todos', sort:'date-desc', dateFrom:'', dateTo:'' })
  const [resFilters, setResFilters] = useState({ month: defaultMonth, type:'Resgate', bank:'Todos', sort:'date-desc', dateFrom:'', dateTo:'' })
  const [showPopulares, setShowPopulares] = useState(false)

  // Simulador
  const [simBanco, setSimBanco]   = useState('Nubank')
  const [simProduto, setSimProduto] = useState('RDB Nubank 110% CDI')
  const [simValor, setSimValor]   = useState('')
  const [simMeses, setSimMeses]   = useState('12')
  const [simDesc, setSimDesc]     = useState('')
  const [simDate, setSimDate]     = useState(now.toISOString().split('T')[0])
  const [saving, setSaving]       = useState(false)
  const [success, setSuccess]     = useState(false)

  // Resgate form
  const [showResgate, setShowResgate] = useState(false)
  const [resValor, setResValor]   = useState('')
  const [resBanco, setResBanco]   = useState('')
  const [resDate, setResDate]     = useState(now.toISOString().split('T')[0])
  const [resDesc, setResDesc]     = useState('')
  const [savingRes, setSavingRes] = useState(false)
  const [successRes, setSuccessRes] = useState(false)

  const filtered = useMemo(() => {
    return transactions.filter(t => {
      const d = t.date instanceof Date ? t.date : new Date(t.date)
      const m = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
      const mOk = filters.month ? m === filters.month : true
      const fromOk = filters.dateFrom ? d >= new Date(filters.dateFrom) : true
      const toOk   = filters.dateTo   ? d <= new Date(filters.dateTo+'T23:59:59') : true
      return mOk && fromOk && toOk && t.type === 'Investimento' &&
        (filters.bank === 'Todos' || t.bank === filters.bank)
    }).sort((a,b) => {
      const da = a.date instanceof Date ? a.date : new Date(a.date)
      const db = b.date instanceof Date ? b.date : new Date(b.date)
      return filters.sort === 'date-asc' ? da-db : db-da
    })
  }, [transactions, filters])

  const resgates = useMemo(() => {
    return transactions.filter(t => {
      const d = t.date instanceof Date ? t.date : new Date(t.date)
      const m = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
      const mOk = resFilters.month ? m === resFilters.month : true
      const fromOk = resFilters.dateFrom ? d >= new Date(resFilters.dateFrom) : true
      const toOk   = resFilters.dateTo   ? d <= new Date(resFilters.dateTo+'T23:59:59') : true
      return mOk && fromOk && toOk && t.type === 'Resgate' &&
        (resFilters.bank === 'Todos' || t.bank === resFilters.bank)
    }).sort((a,b) => {
      const da = a.date instanceof Date ? a.date : new Date(a.date)
      const db = b.date instanceof Date ? b.date : new Date(b.date)
      return resFilters.sort === 'date-asc' ? da-db : db-da
    })
  }, [transactions, resFilters])

  const totalInvestido = useMemo(() => filtered.reduce((s,t)=>s+(parseFloat(t.value)||0),0), [filtered])
  const totalResgatado = useMemo(() => resgates.reduce((s,t)=>s+(parseFloat(t.value)||0),0), [resgates])

  const inv = ALL_INVESTMENTS.find(i=>i.name===simProduto) || ALL_INVESTMENTS[0]
  const principal = parseFloat(simValor) || 0
  const meses = parseInt(simMeses)||12
  const rendDiario = calcDiario(principal||totalInvestido, inv.rate)
  const rend12m    = calcRendimento(principal||totalInvestido, inv.rate, 12)
  const rendPeriodo= calcRendimento(principal||totalInvestido, inv.rate, meses)

  const bancosSimFiltro  = [...new Set(ALL_INVESTMENTS.map(i=>i.bank))]
  const produtosFiltro   = ALL_INVESTMENTS.filter(i=>i.bank===simBanco)

  async function handleInvestir() {
    if (!simValor || parseFloat(simValor)<=0) return
    setSaving(true)
    await addTransaction({ bank:simBanco, type:'Investimento', value:parseFloat(simValor), date:new Date(simDate+'T12:00:00'), descricao:simDesc||inv.name, sign:'+' })
    setSaving(false); setSuccess(true); setSimValor(''); setSimDesc('')
    setTimeout(()=>setSuccess(false),3000)
  }

  async function handleResgate() {
    if (!resValor || parseFloat(resValor)<=0 || !resBanco) return
    setSavingRes(true)
    await addTransaction({ bank:resBanco, type:'Resgate', value:parseFloat(resValor), date:new Date(resDate+'T12:00:00'), descricao:resDesc||'Resgate de investimento', sign:'-' })
    setSavingRes(false); setSuccessRes(true); setResValor(''); setResDesc(''); setResBanco('')
    setTimeout(()=>setSuccessRes(false),3000)
  }

  const userBanks = useMemo(()=>{ try{return JSON.parse(localStorage.getItem('userBanks')||'[]')}catch(e){return[]} },[])

  if (loading) return <div className="page" style={{color:'#fff'}}>Carregando...</div>

  return (
    <div className="page">
      <div style={{marginBottom:20}}>
        <h1 style={{color:'#fff',fontWeight:900,fontSize:26,marginBottom:4}}>Rendimentos</h1>
        <div style={{fontSize:13,color:'#868686'}}>Aportes, resgates e simulações</div>
      </div>

      {/* KPIs */}
      {(totalInvestido > 0 || totalResgatado > 0) && (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12,marginBottom:18}}>
          {totalInvestido > 0 && <>
            <div className="panel" style={{padding:'16px 18px',borderTop:'3px solid #81bf65'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1}}>TOTAL INVESTIDO</div>
              <div style={{fontSize:22,fontWeight:900,color:'#81bf65',marginTop:4}}>R$ {totalInvestido.toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
            </div>
            <div className="panel" style={{padding:'16px 18px',borderTop:'3px solid #1d8306'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1}}>RENDIMENTO EST. 12M</div>
              <div style={{fontSize:22,fontWeight:900,color:'#1d8306',marginTop:4}}>+ R$ {rend12m.toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
            </div>
            <div className="panel" style={{padding:'16px 18px',borderTop:'3px solid #ffd800'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1}}>RENDIMENTO DIÁRIO</div>
              <div style={{fontSize:22,fontWeight:900,color:'#b07d00',marginTop:4}}>+ R$ {rendDiario.toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
            </div>
          </>}
          {totalResgatado > 0 && (
            <div className="panel" style={{padding:'16px 18px',borderTop:'3px solid #ff0000'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1}}>TOTAL RESGATADO</div>
              <div style={{fontSize:22,fontWeight:900,color:'#ff0000',marginTop:4}}>R$ {totalResgatado.toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
            </div>
          )}
        </div>
      )}

      {/* ── 1. INVESTIR ── */}
      <div className="panel" style={{marginBottom:18,padding:'20px 24px'}}>
        <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:16}}>INVESTIR</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12,marginBottom:12}}>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>BANCO</div>
            <select value={simBanco} onChange={e=>{setSimBanco(e.target.value);setSimProduto(ALL_INVESTMENTS.find(i=>i.bank===e.target.value)?.name||'')}}
              style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',background:'#fff'}}>
              {bancosSimFiltro.map(b=><option key={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>PRODUTO</div>
            <select value={simProduto} onChange={e=>setSimProduto(e.target.value)}
              style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',background:'#fff'}}>
              {produtosFiltro.map(i=><option key={i.name}>{i.name}</option>)}
            </select>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>VALOR (R$)</div>
            <input type="number" placeholder="0,00" value={simValor} onChange={e=>setSimValor(e.target.value)}
              style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',boxSizing:'border-box'}}/>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>PERÍODO</div>
            <select value={simMeses} onChange={e=>setSimMeses(e.target.value)}
              style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',background:'#fff'}}>
              {[1,3,6,12,24,36,60].map(m=><option key={m} value={m}>{m} {m===1?'mês':'meses'}</option>)}
            </select>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>DATA</div>
            <input type="date" value={simDate} onChange={e=>setSimDate(e.target.value)}
              style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',colorScheme:'light',boxSizing:'border-box'}}/>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>DESCRIÇÃO</div>
            <input type="text" placeholder="Opcional..." value={simDesc} onChange={e=>setSimDesc(e.target.value)}
              style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',boxSizing:'border-box'}}/>
          </div>
        </div>
        {inv && (
          <div style={{background:'#f8f8f8',borderRadius:10,padding:'10px 14px',marginBottom:12,display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
            <span style={{background:TYPE_COLORS[inv.type]||'#868686',color:'#fff',borderRadius:20,padding:'3px 10px',fontWeight:700,fontSize:11}}>{inv.type}</span>
            <span style={{fontSize:13,color:'#555',flex:1}}>{inv.desc}</span>
            <span style={{fontWeight:900,fontSize:14,color:'#1d8306'}}>{(inv.rate*100).toFixed(2)}% a.a.</span>
          </div>
        )}
        {principal > 0 && (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(110px,1fr))',gap:10,marginBottom:14}}>
            {[
              {label:'Diário',   val:`+R$ ${calcDiario(principal,inv.rate).toLocaleString('pt-BR',{minimumFractionDigits:2})}`},
              {label:'12 meses', val:`+R$ ${calcRendimento(principal,inv.rate,12).toLocaleString('pt-BR',{minimumFractionDigits:2})}`},
              {label:`${meses}m`,val:`+R$ ${rendPeriodo.toLocaleString('pt-BR',{minimumFractionDigits:2})}`},
            ].map((item,i)=>(
              <div key={i} style={{padding:'12px',background:'#f8f8f8',borderRadius:10,textAlign:'center'}}>
                <div style={{fontSize:10,color:'#868686',fontWeight:700,marginBottom:4}}>{item.label.toUpperCase()}</div>
                <div style={{fontSize:15,fontWeight:900,color:'#1d8306'}}>{item.val}</div>
              </div>
            ))}
            <div style={{padding:'12px',background:'#1d8306',borderRadius:10,textAlign:'center'}}>
              <div style={{fontSize:10,color:'rgba(255,255,255,0.7)',fontWeight:700,marginBottom:4}}>TOTAL FINAL</div>
              <div style={{fontSize:15,fontWeight:900,color:'#fff'}}>R$ {(principal+rendPeriodo).toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
            </div>
          </div>
        )}
        {success && <div style={{background:'#e8f5e2',border:'1px solid #1d8306',color:'#1d8306',borderRadius:10,padding:'10px 14px',marginBottom:12,fontSize:13,fontWeight:700}}>Investimento registrado!</div>}
        <button onClick={handleInvestir} disabled={saving||!simValor||parseFloat(simValor)<=0}
          style={{width:'100%',padding:'13px',background:simValor&&parseFloat(simValor)>0?'#1d8306':'#e0e0e0',border:'none',borderRadius:12,color:simValor&&parseFloat(simValor)>0?'#fff':'#aaa',fontSize:15,fontWeight:700,cursor:simValor&&parseFloat(simValor)>0?'pointer':'not-allowed',fontFamily:'inherit',transition:'all 0.2s'}}>
          {saving ? 'Registrando...' : 'Registrar investimento'}
        </button>
      </div>

      {/* ── 2. MEUS APORTES ── */}
      <div className="panel" style={{marginBottom:18}}>
        <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:4}}>MEUS APORTES</div>
        <div style={{fontSize:12,color:'#aaa',marginBottom:12}}>Rendimento calculado diariamente com base no produto de cada banco</div>
        <FilterBar filters={filters} onChange={setFilters} count={filtered.length}/>
        {filtered.length === 0 ? (
          <div style={{textAlign:'center',color:'#999',padding:30}}>Nenhum investimento no período.</div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            {filtered.map(t=>{
              const d = t.date instanceof Date ? t.date : new Date(t.date)
              const principal = parseFloat(t.value)||0
              // Find best matching product for this bank
              const prodInv = ALL_INVESTMENTS.find(i=>
                i.bank===t.bank && (t.descricao||'').includes(i.type)
              ) || ALL_INVESTMENTS.find(i=>i.bank===t.bank) || ALL_INVESTMENTS[0]

              // Live calculation
              const diasDesde   = Math.max(0, Math.floor((now-d)/86400000))
              const horasDesde  = Math.max(0, (now-d)/3600000)
              const rendAcum    = calcRendimento(principal, prodInv.rate, diasDesde/30)
              const rendHoje    = calcDiario(principal, prodInv.rate)
              const rendHora    = rendHoje / 24
              const totalAtual  = principal + rendAcum
              const pctGanho    = principal > 0 ? (rendAcum/principal*100) : 0
              const bankColor   = getBankColor(t.bank)

              return (
                <div key={t.id} style={{
                  borderRadius:14,
                  border:`1.5px solid ${bankColor}30`,
                  background:`${bankColor}08`,
                  overflow:'hidden',
                }}>
                  {/* Header do card — cor do banco */}
                  <div style={{
                    background: bankColor,
                    padding:'12px 16px',
                    display:'flex',
                    justifyContent:'space-between',
                    alignItems:'center',
                    flexWrap:'wrap',
                    gap:8,
                  }}>
                    <div>
                      <div style={{fontSize:11,fontWeight:700,color:'rgba(255,255,255,0.7)',letterSpacing:1}}>
                        {t.bank.toUpperCase()}
                        {prodInv && <span style={{marginLeft:8,background:'rgba(255,255,255,0.2)',borderRadius:20,padding:'2px 8px',fontSize:10}}>{prodInv.type}</span>}
                      </div>
                      <div style={{fontSize:12,color:'rgba(255,255,255,0.8)',marginTop:2}}>
                        {t.descricao || prodInv?.name || 'Investimento'}
                      </div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontSize:10,color:'rgba(255,255,255,0.6)'}}>Aplicado em {format(d,'dd/MM/yyyy')}</div>
                      <div style={{fontSize:10,color:'rgba(255,255,255,0.6)'}}>{diasDesde} {diasDesde===1?'dia':'dias'} investido{diasDesde!==1?'s':''}</div>
                    </div>
                  </div>

                  {/* Corpo do card */}
                  <div style={{padding:'14px 16px'}}>
                    {/* Valor aplicado vs total atual */}
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:12}}>
                      <div>
                        <div style={{fontSize:11,color:'#868686',fontWeight:700,marginBottom:4}}>VALOR APLICADO</div>
                        <div style={{fontSize:18,fontWeight:900,color:'#111'}}>
                          R$ {principal.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                        </div>
                      </div>
                      <div>
                        <div style={{fontSize:11,color:'#868686',fontWeight:700,marginBottom:4}}>VALOR ATUAL</div>
                        <div style={{fontSize:18,fontWeight:900,color:'#1d8306'}}>
                          R$ {totalAtual.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                        </div>
                      </div>
                    </div>

                    {/* Rendimentos */}
                    {diasDesde > 0 && (
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:12}}>
                        <div style={{background:'#f0faf0',borderRadius:10,padding:'10px',textAlign:'center',border:'1px solid #c8e8c0'}}>
                          <div style={{fontSize:10,color:'#868686',fontWeight:700,marginBottom:3}}>RENDIMENTO TOTAL</div>
                          <div style={{fontSize:15,fontWeight:900,color:'#1d8306'}}>+R$ {rendAcum.toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
                          <div style={{fontSize:10,color:'#81bf65',marginTop:2}}>+{pctGanho.toFixed(3)}%</div>
                        </div>
                        <div style={{background:'#f8f8f8',borderRadius:10,padding:'10px',textAlign:'center',border:'1px solid #f0f0f0'}}>
                          <div style={{fontSize:10,color:'#868686',fontWeight:700,marginBottom:3}}>RENDIMENTO HOJE</div>
                          <div style={{fontSize:15,fontWeight:900,color:'#1d8306'}}>+R$ {rendHoje.toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
                          <div style={{fontSize:10,color:'#aaa',marginTop:2}}>por dia</div>
                        </div>
                        <div style={{background:'#f8f8f8',borderRadius:10,padding:'10px',textAlign:'center',border:'1px solid #f0f0f0'}}>
                          <div style={{fontSize:10,color:'#868686',fontWeight:700,marginBottom:3}}>POR HORA</div>
                          <div style={{fontSize:15,fontWeight:900,color:'#81bf65'}}>+R$ {rendHora.toLocaleString('pt-BR',{minimumFractionDigits:4})}</div>
                          <div style={{fontSize:10,color:'#aaa',marginTop:2}}>estimado</div>
                        </div>
                      </div>
                    )}

                    {/* Taxa do produto */}
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:12,color:'#868686'}}>
                      <span>{prodInv?.desc || '100% CDI · liquidez diária'}</span>
                      <span style={{fontWeight:700,color:'#1d8306'}}>{((prodInv?.rate||0)*100).toFixed(2)}% a.a.</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── 3. INVESTIMENTOS POPULARES (colapsável) ── */}
      <div className="panel" style={{marginBottom:18}}>
        <button onClick={()=>setShowPopulares(p=>!p)}
          style={{width:'100%',display:'flex',justifyContent:'space-between',alignItems:'center',background:'none',border:'none',cursor:'pointer',fontFamily:'inherit',padding:0}}>
          <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1}}>INVESTIMENTOS POPULARES</div>
          <span style={{fontSize:18,color:'#868686',fontWeight:700,lineHeight:1,transition:'transform 0.2s',transform:showPopulares?'rotate(180deg)':'rotate(0deg)'}}>▾</span>
        </button>
        {showPopulares && (
          <div style={{marginTop:12}}>
            <div style={{fontSize:12,color:'#aaa',marginBottom:12}}>Ordenados por rentabilidade · clique para simular</div>
            <div style={{maxHeight:360,overflowY:'auto',display:'flex',flexDirection:'column',gap:8,paddingRight:4}}>
              {ALL_INVESTMENTS.map((item,idx)=>(
                <div key={idx} onClick={()=>{setSimBanco(item.bank);setSimProduto(item.name);window.scrollTo({top:0,behavior:'smooth'})}}
                  style={{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',borderRadius:10,border:`1.5px solid ${simProduto===item.name?'#1d8306':'#f0f0f0'}`,cursor:'pointer',background:simProduto===item.name?'#f0faf0':'#fff',transition:'all 0.15s',position:'relative'}}>
                  {idx < 3 && (
                    <div style={{position:'absolute',top:-8,right:10,background:'#1d8306',color:'#fff',fontSize:10,fontWeight:700,borderRadius:20,padding:'2px 8px'}}>
                      Top {idx+1}
                    </div>
                  )}
                  <div style={{width:10,height:10,borderRadius:'50%',background:getBankColor(item.bank),flexShrink:0}}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                      <span style={{fontWeight:700,fontSize:13,color:'#111'}}>{item.name}</span>
                      <span style={{background:TYPE_BG[item.type]||'#f0f0f0',color:TYPE_COLORS[item.type]||'#555',borderRadius:20,padding:'2px 8px',fontWeight:700,fontSize:11}}>{item.type}</span>
                    </div>
                    <div style={{fontSize:12,color:'#868686',marginTop:2}}>{item.desc}</div>
                  </div>
                  <div style={{fontWeight:900,fontSize:14,color:idx<3?'#1d8306':'#555',whiteSpace:'nowrap'}}>{(item.rate*100).toFixed(2)}% a.a.</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── 4. RESGATES ── */}
      <div className="panel" style={{marginBottom:18,padding:'20px 24px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16,flexWrap:'wrap',gap:10}}>
          <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1}}>RESGATES</div>
          <button onClick={()=>setShowResgate(p=>!p)}
            style={{padding:'9px 18px',background:showResgate?'#f0f0f0':'#c60d45',border:'none',borderRadius:10,color:showResgate?'#555':'#fff',fontWeight:700,fontSize:13,cursor:'pointer',fontFamily:'inherit',transition:'all 0.15s'}}>
            {showResgate ? 'Cancelar' : '+ Registrar resgate'}
          </button>
        </div>

        {showResgate && (
          <div style={{background:'#fff5f5',borderRadius:12,padding:'16px',marginBottom:16,border:'1px solid #ffcccc'}}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12,marginBottom:12}}>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>BANCO</div>
                <select value={resBanco} onChange={e=>setResBanco(e.target.value)}
                  style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',background:'#fff',boxSizing:'border-box'}}>
                  <option value="">Selecione...</option>
                  {userBanks.map(b=><option key={b.name} value={b.name}>{b.name}</option>)}
                  {bancosSimFiltro.filter(b=>b!=='Geral'&&!userBanks.find(u=>u.name===b)).map(b=><option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>VALOR (R$)</div>
                <input type="number" placeholder="0,00" value={resValor} onChange={e=>setResValor(e.target.value)}
                  style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',boxSizing:'border-box'}}/>
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>DATA</div>
                <input type="date" value={resDate} onChange={e=>setResDate(e.target.value)}
                  style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',colorScheme:'light',boxSizing:'border-box'}}/>
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:'#868686',letterSpacing:1,marginBottom:6}}>DESCRIÇÃO</div>
                <input type="text" placeholder="Ex: Resgate CDB vencido..." value={resDesc} onChange={e=>setResDesc(e.target.value)}
                  style={{width:'100%',padding:'10px 12px',border:'1.5px solid #e0e0e0',borderRadius:10,fontSize:14,fontFamily:'inherit',outline:'none',boxSizing:'border-box'}}/>
              </div>
            </div>
            {successRes && <div style={{background:'#fff0f0',border:'1px solid #ff0000',color:'#c60d45',borderRadius:10,padding:'10px 14px',marginBottom:12,fontSize:13,fontWeight:700}}>Resgate registrado!</div>}
            <button onClick={handleResgate} disabled={savingRes||!resValor||!resBanco}
              style={{width:'100%',padding:'13px',background:resValor&&resBanco?'#c60d45':'#e0e0e0',border:'none',borderRadius:12,color:resValor&&resBanco?'#fff':'#aaa',fontSize:15,fontWeight:700,cursor:resValor&&resBanco?'pointer':'not-allowed',fontFamily:'inherit'}}>
              {savingRes ? 'Registrando...' : 'Confirmar resgate'}
            </button>
          </div>
        )}

        <FilterBar filters={resFilters} onChange={setResFilters} count={resgates.length}/>
        {resgates.length === 0 ? (
          <div style={{textAlign:'center',color:'#999',padding:24,fontSize:13}}>Nenhum resgate registrado no período.</div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:8,marginTop:8}}>
            {resgates.map(t=>{
              const d = t.date instanceof Date ? t.date : new Date(t.date)
              return (
                <div key={t.id} style={{display:'flex',alignItems:'flex-start',gap:12,padding:'14px 16px',borderRadius:10,border:'1px solid #ffeeee',background:'#fffafa',flexWrap:'wrap'}}>
                  <span style={{fontSize:16,fontWeight:900,color:'#c60d45',flexShrink:0,marginTop:2}}>↓</span>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
                      <span style={{fontSize:17,fontWeight:900,color:'#111'}}>R$ {parseFloat(t.value).toLocaleString('pt-BR',{minimumFractionDigits:2})}</span>
                      <span style={{color:'#aaa',fontSize:12}}>{format(d,'dd/MM/yyyy')}</span>
                    </div>
                    {t.descricao && <div style={{fontSize:12,color:'#999',marginTop:2}}>{t.descricao}</div>}
                    <div style={{marginTop:6}}>
                      <span style={{background:getBankColor(t.bank),color:'#fff',borderRadius:30,padding:'3px 10px',fontWeight:700,fontSize:11}}>{t.bank}</span>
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
