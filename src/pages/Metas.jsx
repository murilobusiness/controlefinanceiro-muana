import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useGoals } from '../hooks/useGoals'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const SONHOS = [
  'Reserva de emergência','Casa própria','Carro novo','Viagem dos sonhos',
  'Aposentadoria tranquila','Educação dos filhos','Negócio próprio',
  'Quitar dívidas','Intercâmbio ou pós-graduação','Reforma da casa',
]

const CONQUISTA_CATS = [
  { label: 'Financeiro',  color: '#1d8306', bg: '#e8f5e2' },
  { label: 'Pessoal',     color: '#820ad1', bg: '#f3e8ff' },
  { label: 'Profissional',color: '#0070af', bg: '#e0f0ff' },
  { label: 'Família',     color: '#c60d45', bg: '#fff0f5' },
  { label: 'Saúde',       color: '#ff6200', bg: '#fff3ee' },
  { label: 'Aprendizado', color: '#b07d00', bg: '#fff8e1' },
]

export default function Metas() {
  const { goals, loading, addGoal, updateGoal, deleteGoal } = useGoals()
  const location = useLocation()
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    if (location.state?.openForm) {
      setShowForm(location.state.openForm)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [location.state])
  const [form, setForm]                 = useState({ name:'', target:'', deadline:'', sonho:'' })
  const [cForm, setCForm]               = useState({ titulo:'', descricao:'', data: new Date().toISOString().split('T')[0], categoria:'Financeiro', valor:'' })
  const [saving, setSaving]             = useState(false)
  const [confirmDel, setConfirmDel]     = useState(null)
  const [aporteInput, setAporteInput]   = useState({})
  const [showAporte, setShowAporte]     = useState({})

  // Separar metas de conquistas
  const metas      = goals.filter(g => g.tipo !== 'conquista' && !g.concluida)
  const concluidas = goals.filter(g => g.tipo !== 'conquista' && g.concluida)
  const conquistas = goals.filter(g => g.tipo === 'conquista').sort((a,b) => {
    const da = a.dataConquista || ''
    const db = b.dataConquista || ''
    return db.localeCompare(da)
  })

  async function handleSaveMeta(e) {
    e.preventDefault()
    if (!form.target) return
    const name = form.name || form.sonho
    if (!name) return
    setSaving(true)
    await addGoal({ name, target: parseFloat(form.target), deadline: form.deadline, sonho: form.sonho, saved: 0, aportes: [], concluida: false, tipo: 'meta' })
    setSaving(false)
    setShowForm(false)
    setForm({ name:'', target:'', deadline:'', sonho:'' })
  }

  async function handleSaveConquista(e) {
    e.preventDefault()
    if (!cForm.titulo) return
    setSaving(true)
    await addGoal({
      name: cForm.titulo,
      tipo: 'conquista',
      descricao: cForm.descricao,
      dataConquista: cForm.data,
      categoria: cForm.categoria,
      valorEconomizado: cForm.valor ? parseFloat(cForm.valor) : null,
      concluida: true,
    })
    setSaving(false)
    setShowForm(false)
    setCForm({ titulo:'', descricao:'', data: new Date().toISOString().split('T')[0], categoria:'Financeiro', valor:'' })
  }

  async function handleAporte(goal) {
    const val = parseFloat(aporteInput[goal.id]||'')
    if (!val || val <= 0) return
    const { doc, updateDoc } = await import('firebase/firestore')
    const { db } = await import('../firebase')
    const newSaved   = (goal.saved||0) + val
    const newAportes = [...(goal.aportes||[]), { value: val, date: new Date().toISOString().split('T')[0] }]
    await updateDoc(doc(db,'goals',goal.id), { saved: newSaved, aportes: newAportes })
    setAporteInput(p => ({...p,[goal.id]:''}))
    setShowAporte(p => ({...p,[goal.id]:false}))
  }

  if (loading) return <div className="page" style={{ color:'#fff' }}>Carregando...</div>

  const inputStyle = { width:'100%', padding:'10px 14px', border:'1.5px solid #e0e0e0', borderRadius:10, fontSize:14, fontFamily:'inherit', outline:'none', boxSizing:'border-box' }

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12, marginBottom:24 }}>
        <div>
          <h1 style={{ color:'#fff', fontWeight:900, fontSize:26, marginBottom:4 }}>Metas & Conquistas</h1>
          <div style={{ fontSize:13, color:'#868686' }}>Realize seus sonhos e celebre cada vitória</div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => setShowForm(showForm==='meta'?false:'meta')} style={{
            padding:'11px 18px', background:'#1d8306', border:'none', borderRadius:12,
            color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit',
          }}>+ Nova meta</button>
          <button onClick={() => setShowForm(showForm==='conquista'?false:'conquista')} style={{
            padding:'11px 18px', background:'#b07d00', border:'none', borderRadius:12,
            color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit',
          }}>+ Registrar conquista</button>
        </div>
      </div>

      {/* Form — Nova Meta */}
      {showForm === 'meta' && (
        <div className="panel" style={{ marginBottom:20, padding:'22px 24px', borderTop:'3px solid #1d8306' }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:16 }}>NOVA META FINANCEIRA</div>
          <form onSubmit={handleSaveMeta}>
            <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:16 }}>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>SONHO</div>
                <select value={form.sonho} onChange={e => setForm(p=>({...p, sonho:e.target.value, name:e.target.value==='outro'?'':e.target.value}))}
                  style={{ ...inputStyle, cursor:'pointer', background:'#fff' }} required>
                  <option value="">Selecione seu sonho...</option>
                  {SONHOS.map(s => <option key={s} value={s}>{s}</option>)}
                  <option value="outro">Outro (personalizado)</option>
                </select>
              </div>
              {form.sonho === 'outro' && (
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>NOME PERSONALIZADO</div>
                  <input type="text" placeholder="Descreva seu sonho..." value={form.name}
                    onChange={e => setForm(p=>({...p,name:e.target.value}))} style={inputStyle} />
                </div>
              )}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>VALOR ALVO (R$)</div>
                  <input type="number" placeholder="0,00" value={form.target}
                    onChange={e => setForm(p=>({...p,target:e.target.value}))} required style={inputStyle} />
                </div>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>PRAZO</div>
                  <input type="month" value={form.deadline} onChange={e => setForm(p=>({...p,deadline:e.target.value}))}
                    style={{ ...inputStyle, colorScheme:'light' }} />
                </div>
              </div>
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button type="submit" disabled={saving} style={{ flex:1, padding:'13px', background:'#1d8306', border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                {saving?'Salvando...':'Criar meta'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding:'13px 20px', background:'#f0f0f0', border:'none', borderRadius:12, color:'#555', fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Form — Registrar Conquista */}
      {showForm === 'conquista' && (
        <div className="panel" style={{ marginBottom:20, padding:'22px 24px', borderTop:'3px solid #b07d00' }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:16 }}>REGISTRAR CONQUISTA</div>
          <form onSubmit={handleSaveConquista}>
            <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:16 }}>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>O QUE VOCÊ CONQUISTOU?</div>
                <input type="text" placeholder="Ex: Comprei minha geladeira, Quitei o cartão, Fiz minha primeira viagem..."
                  value={cForm.titulo} onChange={e => setCForm(p=>({...p,titulo:e.target.value}))} required style={inputStyle} />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>CATEGORIA</div>
                  <select value={cForm.categoria} onChange={e => setCForm(p=>({...p,categoria:e.target.value}))}
                    style={{ ...inputStyle, cursor:'pointer', background:'#fff' }}>
                    {CONQUISTA_CATS.map(c => <option key={c.label} value={c.label}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>DATA DA CONQUISTA</div>
                  <input type="date" value={cForm.data} onChange={e => setCForm(p=>({...p,data:e.target.value}))}
                    style={{ ...inputStyle, colorScheme:'light' }} />
                </div>
              </div>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>DESCRIÇÃO <span style={{ color:'#aaa', fontWeight:400 }}>/ opcional</span></div>
                <input type="text" placeholder="Conta um pouco mais sobre essa conquista..."
                  value={cForm.descricao} onChange={e => setCForm(p=>({...p,descricao:e.target.value}))} style={inputStyle} />
              </div>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:6 }}>QUANTO VOCÊ ECONOMIZOU / INVESTIU? <span style={{ color:'#aaa', fontWeight:400 }}>/ opcional</span></div>
                <input type="number" placeholder="R$ 0,00"
                  value={cForm.valor} onChange={e => setCForm(p=>({...p,valor:e.target.value}))} style={inputStyle} />
              </div>
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button type="submit" disabled={saving} style={{ flex:1, padding:'13px', background:'#b07d00', border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                {saving?'Registrando...':'Registrar conquista'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding:'13px 20px', background:'#f0f0f0', border:'none', borderRadius:12, color:'#555', fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Empty state */}
      {goals.length === 0 && !showForm && (
        <div className="panel" style={{ textAlign:'center', padding:'60px 20px' }}>
          <div style={{ fontWeight:900, fontSize:18, marginBottom:8, color:'#111' }}>Nenhuma meta ou conquista</div>
          <div style={{ fontSize:14, color:'#868686', marginBottom:24 }}>
            Crie metas para acumular e registre cada conquista da sua jornada.
          </div>
          <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
            <button onClick={() => setShowForm('meta')} style={{ padding:'12px 24px', background:'#1d8306', border:'none', borderRadius:12, color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
              Criar primeira meta
            </button>
            <button onClick={() => setShowForm('conquista')} style={{ padding:'12px 24px', background:'#b07d00', border:'none', borderRadius:12, color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
              Registrar conquista
            </button>
          </div>
        </div>
      )}

      {/* ── METAS ATIVAS ── */}
      {metas.length > 0 && (
        <div style={{ marginBottom:28 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:12 }}>METAS EM ANDAMENTO</div>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {metas.map(goal => {
              const saved = goal.saved||0
              const pct   = Math.min(100, goal.target>0?(saved/goal.target*100):0)
              const done  = pct >= 100
              const color = done?'#1d8306':pct>=60?'#81bf65':pct>=30?'#b07d00':'#ff0000'
              const monthsLeft = goal.deadline ? (() => {
                const [y,m] = goal.deadline.split('-')
                const dl=new Date(parseInt(y),parseInt(m)-1), now=new Date()
                return Math.max(0,(dl.getFullYear()-now.getFullYear())*12+dl.getMonth()-now.getMonth())
              })() : null
              const perMonth = monthsLeft>0 ? Math.max(0,goal.target-saved)/monthsLeft : null
              const isAporteOpen = showAporte[goal.id]

              return (
                <div key={goal.id} className="panel" style={{ padding:'20px 24px', borderTop:`3px solid ${color}` }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8, marginBottom:14, flexWrap:'wrap' }}>
                    <div>
                      <div style={{ fontWeight:900, fontSize:17, color:'#111', marginBottom:2 }}>{goal.name}</div>
                      {goal.deadline && (
                        <div style={{ fontSize:12, color:'#868686' }}>
                          Prazo: {format(new Date(goal.deadline+'-01'),"MMMM 'de' yyyy",{locale:ptBR})}
                          {monthsLeft!==null&&monthsLeft>0&&<span style={{ color:'#1d8306',marginLeft:8,fontWeight:700 }}>· {monthsLeft} {monthsLeft===1?'mês':'meses'}</span>}
                          {monthsLeft===0&&<span style={{ color:'#ff0000',marginLeft:8,fontWeight:700 }}>· Vence este mês!</span>}
                        </div>
                      )}
                    </div>
                    <button onClick={() => setConfirmDel(goal.id)} style={{ background:'none',border:'none',color:'#ccc',cursor:'pointer',fontSize:20,padding:'0 4px',lineHeight:1 }}>×</button>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:8, flexWrap:'wrap', gap:8 }}>
                    <span style={{ fontSize:24, fontWeight:900, color }}>R$ {saved.toLocaleString('pt-BR',{minimumFractionDigits:2})}</span>
                    <span style={{ fontSize:14, color:'#868686' }}>de R$ {goal.target.toLocaleString('pt-BR',{minimumFractionDigits:2})}</span>
                  </div>
                  <div style={{ height:12, background:'#f0f0f0', borderRadius:99, overflow:'hidden', marginBottom:14 }}>
                    <div style={{ height:'100%', width:`${pct}%`, background:color, borderRadius:99, transition:'width 0.5s ease' }}/>
                  </div>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', marginBottom:14 }}>
                    <span style={{ background:done?'#e8f5e2':'#f8f8f8', color:done?'#1d8306':'#555', borderRadius:30, padding:'5px 14px', fontWeight:700, fontSize:13, border:`1px solid ${done?'#c8e8c0':'#f0f0f0'}` }}>
                      {pct.toFixed(0)}% concluído
                    </span>
                    {!done&&<span style={{ background:'#f8f8f8', color:'#555', borderRadius:30, padding:'5px 14px', fontSize:12, border:'1px solid #f0f0f0' }}>Faltam R$ {Math.max(0,goal.target-saved).toLocaleString('pt-BR',{minimumFractionDigits:2})}</span>}
                    {perMonth!==null&&perMonth>0&&<span style={{ background:'#e8f5e2', color:'#1d8306', borderRadius:30, padding:'5px 14px', fontSize:12, fontWeight:600, border:'1px solid #c8e8c0' }}>R$ {perMonth.toLocaleString('pt-BR',{minimumFractionDigits:2})}/mês</span>}
                  </div>
                  {(goal.aportes||[]).length>0&&(
                    <div style={{ marginBottom:14, padding:'10px 14px', background:'#f8f8f8', borderRadius:10, border:'1px solid #f0f0f0' }}>
                      <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:8 }}>APORTES REALIZADOS</div>
                      {(goal.aportes||[]).slice(-5).reverse().map((a,i)=>(
                        <div key={i} style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:4 }}>
                          <span style={{ color:'#1d8306', fontWeight:700 }}>+ R$ {parseFloat(a.value).toLocaleString('pt-BR',{minimumFractionDigits:2})}</span>
                          <span style={{ color:'#aaa' }}>{a.date}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                    <button onClick={() => setShowAporte(p=>({...p,[goal.id]:!p[goal.id]}))}
                      style={{ padding:'10px 18px', background:'#1d8306', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>
                      + Adicionar valor
                    </button>
                    {done&&<button onClick={() => updateGoal(goal.id,{concluida:true})}
                      style={{ padding:'10px 18px', background:'#145c04', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>
                      ✓ Marcar como realizado
                    </button>}
                  </div>
                  {isAporteOpen&&(
                    <div style={{ marginTop:12, display:'flex', gap:8, alignItems:'center', flexWrap:'wrap', padding:'14px', background:'#f0faf0', borderRadius:10, border:'1px solid #c8e8c0' }}>
                      <input type="number" placeholder="Valor do aporte (R$)" value={aporteInput[goal.id]||''}
                        onChange={e => setAporteInput(p=>({...p,[goal.id]:e.target.value}))}
                        onKeyDown={e => e.key==='Enter'&&handleAporte(goal)}
                        className="input-field" style={{ flex:1, minWidth:120, fontSize:16, fontWeight:700 }} autoFocus />
                      <button onClick={() => handleAporte(goal)} style={{ padding:'10px 20px', background:'#1d8306', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:14, cursor:'pointer', fontFamily:'inherit' }}>Confirmar</button>
                      <button onClick={() => setShowAporte(p=>({...p,[goal.id]:false}))} style={{ padding:'10px 14px', background:'#f0f0f0', border:'none', borderRadius:10, color:'#555', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>Cancelar</button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── CONQUISTAS ── */}
      {conquistas.length > 0 && (
        <div style={{ marginBottom:28 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:12 }}>CONQUISTAS REGISTRADAS</div>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {conquistas.map(c => {
              const cat = CONQUISTA_CATS.find(x=>x.label===c.categoria) || CONQUISTA_CATS[0]
              return (
                <div key={c.id} className="panel" style={{ padding:'16px 20px', borderTop:`3px solid ${cat.color}`, display:'flex', alignItems:'flex-start', gap:16 }}>
                  {/* Data em destaque */}
                  <div style={{ flexShrink:0, textAlign:'center', background:cat.bg, borderRadius:10, padding:'8px 12px', minWidth:52, border:`1px solid ${cat.color}30` }}>
                    <div style={{ fontSize:18, fontWeight:900, color:cat.color, lineHeight:1 }}>
                      {c.dataConquista ? c.dataConquista.split('-')[2] : '--'}
                    </div>
                    <div style={{ fontSize:10, color:cat.color, fontWeight:700, marginTop:2 }}>
                      {c.dataConquista ? new Date(c.dataConquista+'T12:00:00').toLocaleString('pt-BR',{month:'short'}).toUpperCase().replace('.','') : '---'}
                    </div>
                    <div style={{ fontSize:10, color:'#aaa', marginTop:1 }}>
                      {c.dataConquista ? c.dataConquista.split('-')[0] : ''}
                    </div>
                  </div>
                  {/* Conteúdo */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8 }}>
                      <div style={{ fontWeight:900, fontSize:15, color:'#111', marginBottom:4 }}>{c.name}</div>
                      <button onClick={() => setConfirmDel(c.id)} style={{ background:'none',border:'none',color:'#ccc',cursor:'pointer',fontSize:18,padding:'0 4px',lineHeight:1,flexShrink:0 }}>×</button>
                    </div>
                    {c.descricao&&<div style={{ fontSize:13, color:'#868686', marginBottom:6 }}>{c.descricao}</div>}
                    <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
                      <span style={{ background:cat.bg, color:cat.color, borderRadius:20, padding:'3px 10px', fontWeight:700, fontSize:11, border:`1px solid ${cat.color}30` }}>{cat.label}</span>
                      {c.valorEconomizado&&<span style={{ background:'#e8f5e2', color:'#1d8306', borderRadius:20, padding:'3px 10px', fontWeight:700, fontSize:11, border:'1px solid #c8e8c0' }}>
                        R$ {parseFloat(c.valorEconomizado).toLocaleString('pt-BR',{minimumFractionDigits:2})} economizados
                      </span>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── METAS CONCLUÍDAS ── */}
      {concluidas.length > 0 && (
        <div>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:12 }}>METAS REALIZADAS ✓</div>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {concluidas.map(goal => (
              <div key={goal.id} className="panel" style={{ padding:'16px 20px', borderTop:'3px solid #1d8306', opacity:0.75 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:10 }}>
                  <div>
                    <div style={{ fontWeight:900, fontSize:15, color:'#111', textDecoration:'line-through', marginBottom:2 }}>{goal.name}</div>
                    <div style={{ fontSize:13, color:'#1d8306', fontWeight:700 }}>✓ Realizado · R$ {(goal.saved||0).toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
                  </div>
                  <div style={{ display:'flex', gap:8 }}>
                    <button onClick={() => updateGoal(goal.id,{concluida:false})} style={{ padding:'8px 14px', background:'#f0f0f0', border:'none', borderRadius:8, color:'#555', fontWeight:600, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>Reabrir</button>
                    <button onClick={() => setConfirmDel(goal.id)} style={{ background:'none',border:'none',color:'#ccc',cursor:'pointer',fontSize:18,padding:'0 4px' }}>×</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal confirmar delete */}
      {confirmDel&&(
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:16 }}>
          <div style={{ background:'#fff',borderRadius:20,padding:32,maxWidth:340,width:'100%',textAlign:'center' }}>
            <div style={{ fontWeight:900,fontSize:18,marginBottom:8,color:'#111' }}>Excluir?</div>
            <div style={{ color:'#868686',fontSize:14,marginBottom:24 }}>Esta ação não pode ser desfeita.</div>
            <div style={{ display:'flex',gap:10 }}>
              <button style={{ flex:1,padding:'12px',background:'#f0f0f0',border:'none',borderRadius:12,fontWeight:700,cursor:'pointer',fontFamily:'inherit',fontSize:14,color:'#555' }} onClick={() => setConfirmDel(null)}>Cancelar</button>
              <button style={{ flex:1,padding:'12px',background:'#ff0000',border:'none',borderRadius:12,color:'#fff',fontWeight:700,cursor:'pointer',fontFamily:'inherit',fontSize:14 }} onClick={async()=>{await deleteGoal(confirmDel);setConfirmDel(null)}}>Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
