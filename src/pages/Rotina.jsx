import React, { useState, useMemo } from 'react'
import { useRotina } from '../hooks/useRotina'
import { format, subDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const CATEGORIAS = ['Exercício', 'Saúde', 'Estudo', 'Negócio', 'Hábito']
const CAT_COLORS = { 'Exercício':'#1d8306', 'Saúde':'#0070af', 'Estudo':'#820ad1', 'Negócio':'#b07d00', 'Hábito':'#555' }

// Widget compacto para o Início
export function RotinaWidget() {
  const { tarefas, historico, loading, checkIn } = useRotina()
  const hoje = new Date().toISOString().split('T')[0]
  const ontem = subDays(new Date(), 1).toISOString().split('T')[0]

  const checkHoje  = historico.find(h => h.dia === hoje)
  const checkOntem = historico.find(h => h.dia === ontem)
  const deveCompensar = checkOntem && !checkOntem.feito

  const [confirmando, setConfirmando] = useState(false)
  const [obs, setObs] = useState('')

  async function marcarFeito() {
    await checkIn(hoje, true, obs)
    setConfirmando(false)
    setObs('')
  }

  if (loading || tarefas.length === 0) return (
    <div className="panel" style={{ padding:'18px 20px', borderTop:'3px solid #868686' }}>
      <div style={{ fontSize:13, fontWeight:900, color:'#111', marginBottom:4 }}>Rotina diária</div>
      <div style={{ fontSize:12, color:'#aaa' }}>
        Nenhuma tarefa configurada.{' '}
        <a href="/rotina" style={{ color:'#1d8306', fontWeight:700 }}>Configurar rotina →</a>
      </div>
    </div>
  )

  const feitoHoje = checkHoje?.feito
  const borderColor = feitoHoje ? '#1d8306' : deveCompensar ? '#ff0000' : '#b07d00'

  return (
    <div className="panel" style={{ padding:'18px 20px', borderTop:`3px solid ${borderColor}` }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
        <div>
          <div style={{ fontSize:13, fontWeight:900, color:'#111', marginBottom:2 }}>Rotina de hoje</div>
          <div style={{ fontSize:11, color:'#868686' }}>{format(new Date(),"dd 'de' MMMM",{locale:ptBR})}</div>
        </div>
        {feitoHoje
          ? <span style={{ background:'#e8f5e2', color:'#1d8306', borderRadius:20, padding:'4px 12px', fontSize:12, fontWeight:700, border:'1px solid #c8e8c0' }}>✓ Feito!</span>
          : deveCompensar
          ? <span style={{ background:'#fff5f5', color:'#ff0000', borderRadius:20, padding:'4px 12px', fontSize:12, fontWeight:700, border:'1px solid #ffc8c8' }}>⚠ Compensar</span>
          : <span style={{ background:'#fff8e1', color:'#b07d00', borderRadius:20, padding:'4px 12px', fontSize:12, fontWeight:700, border:'1px solid #f0dca0' }}>Pendente</span>
        }
      </div>

      {/* Compensação */}
      {deveCompensar && !feitoHoje && (
        <div style={{ background:'#fff5f5', border:'1px solid #ffc8c8', borderRadius:10, padding:'10px 12px', marginBottom:12, fontSize:12, color:'#ff0000', lineHeight:1.5 }}>
          Você não completou a rotina ontem. Hoje precisa compensar fazendo tudo + 20% extra.
        </div>
      )}

      {/* Lista compacta */}
      <div style={{ display:'flex', flexDirection:'column', gap:5, marginBottom:14 }}>
        {tarefas.slice(0,4).map(t => (
          <div key={t.id} style={{ display:'flex', alignItems:'center', gap:8, fontSize:12 }}>
            <div style={{ width:6, height:6, borderRadius:'50%', background:CAT_COLORS[t.categoria]||'#868686', flexShrink:0 }}/>
            <span style={{ color:'#555', flex:1 }}>{t.nome}</span>
            {deveCompensar && !feitoHoje && (
              <span style={{ color:'#ff0000', fontWeight:700, fontSize:11 }}>
                +{Math.ceil((t.quantidade||0)*0.2)} extra
              </span>
            )}
            {t.quantidade && <span style={{ color:'#aaa', fontSize:11 }}>{t.quantidade}{t.unidade||'x'}</span>}
          </div>
        ))}
        {tarefas.length > 4 && <div style={{ fontSize:11, color:'#aaa' }}>+ {tarefas.length-4} mais...</div>}
      </div>

      {/* Botão */}
      {!feitoHoje && (
        !confirmando ? (
          <button onClick={() => setConfirmando(true)} style={{
            width:'100%', padding:'10px', background:'#1d8306', border:'none', borderRadius:10,
            color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit',
          }}>
            ✓ Marcar como feito hoje
          </button>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            <input type="text" placeholder="Observação (opcional)..." value={obs} onChange={e => setObs(e.target.value)}
              className="input-field" style={{ fontSize:12, width:'100%', boxSizing:'border-box' }} />
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={marcarFeito} style={{ flex:1, padding:'9px', background:'#1d8306', border:'none', borderRadius:9, color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>Confirmar</button>
              <button onClick={() => setConfirmando(false)} style={{ padding:'9px 14px', background:'#f0f0f0', border:'none', borderRadius:9, color:'#555', fontWeight:600, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>Cancelar</button>
            </div>
          </div>
        )
      )}

      <a href="/rotina" style={{ display:'block', textAlign:'center', fontSize:11, color:'#aaa', marginTop:10, textDecoration:'none' }}>Ver rotina completa →</a>
    </div>
  )
}

// ── PÁGINA COMPLETA ──
export default function Rotina() {
  const { tarefas, historico, loading, addTarefa, deleteTarefa, checkIn } = useRotina()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState({ nome:'', quantidade:'', unidade:'rep', categoria:'Exercício', dias:'todos' })
  const [saving, setSaving]     = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)
  const [obs, setObs]           = useState('')
  const [confirmando, setConfirmando] = useState(null) // dia

  const hoje = new Date().toISOString().split('T')[0]

  // Últimos 30 dias para o histórico
  const ultimos30 = useMemo(() => {
    const dias = []
    for (let i = 0; i < 30; i++) {
      const d = subDays(new Date(), i)
      dias.push(d.toISOString().split('T')[0])
    }
    return dias
  }, [])

  function getCheck(dia) { return historico.find(h => h.dia === dia) }

  // Streak atual
  const streak = useMemo(() => {
    let s = 0
    for (let i = 0; i < 30; i++) {
      const dia = subDays(new Date(), i).toISOString().split('T')[0]
      if (dia === hoje) continue // não conta hoje ainda
      const c = getCheck(dia)
      if (c?.feito) s++
      else break
    }
    return s
  }, [historico])

  // Dias com compensação pendente
  const pendentes = useMemo(() => ultimos30.filter(dia => {
    if (dia === hoje) return false
    const c = getCheck(dia)
    return c && !c.feito
  }), [historico, ultimos30])

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    await addTarefa({ nome:form.nome, quantidade:parseFloat(form.quantidade)||null, unidade:form.unidade, categoria:form.categoria, dias:form.dias })
    setSaving(false)
    setShowForm(false)
    setForm({ nome:'', quantidade:'', unidade:'rep', categoria:'Exercício', dias:'todos' })
  }

  async function handleCheckIn(dia, feito) {
    await checkIn(dia, feito, obs)
    setConfirmando(null)
    setObs('')
  }

  if (loading) return <div className="page" style={{ color:'#fff' }}>Carregando...</div>

  const checkHoje = getCheck(hoje)

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12, marginBottom:20 }}>
        <div>
          <h1 style={{ color:'#fff', fontWeight:900, fontSize:26, marginBottom:4 }}>Rotina Diária</h1>
          <div style={{ fontSize:13, color:'#868686' }}>Construa disciplina, um dia de cada vez</div>
        </div>
        <button onClick={() => setShowForm(p=>!p)} style={{ padding:'11px 18px', background:'#1d8306', border:'none', borderRadius:12, color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
          + Adicionar tarefa
        </button>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(120px,1fr))', gap:10, marginBottom:16 }}>
        {[
          { label:'STREAK ATUAL', value:`${streak} dias`, color: streak>=7?'#1d8306':streak>=3?'#b07d00':'#ff0000' },
          { label:'FEITO HOJE',   value: checkHoje?.feito?'✓ Sim':'Pendente', color:checkHoje?.feito?'#1d8306':'#868686' },
          { label:'TAREFAS',      value:`${tarefas.length}`, color:'#868686' },
          { label:'FALTAS (30d)', value:`${pendentes.length}`, color:pendentes.length>0?'#ff0000':'#1d8306' },
        ].map((s,i) => (
          <div key={i} className="panel" style={{ padding:'12px 14px', textAlign:'center' }}>
            <div style={{ fontSize:10, fontWeight:700, color:'#555', letterSpacing:1, marginBottom:6 }}>{s.label}</div>
            <div style={{ fontSize:16, fontWeight:900, color:s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Form nova tarefa */}
      {showForm && (
        <div className="panel" style={{ marginBottom:16, padding:'20px 22px', borderTop:'3px solid #1d8306' }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:14 }}>NOVA TAREFA DA ROTINA</div>
          <form onSubmit={handleAdd}>
            <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:14 }}>
              <input type="text" placeholder="Ex: Flexões, Leitura, Meditação, Estudar..." value={form.nome} onChange={e=>setForm(p=>({...p,nome:e.target.value}))} required className="input-field" style={{ fontSize:14, boxSizing:'border-box', width:'100%' }} />
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10 }}>
                <div>
                  <div style={{ fontSize:11, color:'#868686', fontWeight:700, marginBottom:5 }}>QUANTIDADE</div>
                  <input type="number" placeholder="100" value={form.quantidade} onChange={e=>setForm(p=>({...p,quantidade:e.target.value}))} className="input-field" style={{ width:'100%', fontSize:14, boxSizing:'border-box' }} />
                </div>
                <div>
                  <div style={{ fontSize:11, color:'#868686', fontWeight:700, marginBottom:5 }}>UNIDADE</div>
                  <select value={form.unidade} onChange={e=>setForm(p=>({...p,unidade:e.target.value}))} className="input-field" style={{ width:'100%', fontSize:14, boxSizing:'border-box', background:'#fff', cursor:'pointer' }}>
                    {['rep','min','km','páginas','x','ml','g'].map(u=><option key={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{ fontSize:11, color:'#868686', fontWeight:700, marginBottom:5 }}>CATEGORIA</div>
                  <select value={form.categoria} onChange={e=>setForm(p=>({...p,categoria:e.target.value}))} className="input-field" style={{ width:'100%', fontSize:14, boxSizing:'border-box', background:'#fff', cursor:'pointer' }}>
                    {CATEGORIAS.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button type="submit" disabled={saving} style={{ flex:1, padding:'12px', background:'#1d8306', border:'none', borderRadius:12, color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                {saving?'Salvando...':'Adicionar'}
              </button>
              <button type="button" onClick={()=>setShowForm(false)} style={{ padding:'12px 18px', background:'#f0f0f0', border:'none', borderRadius:12, color:'#555', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Lista de tarefas */}
      {tarefas.length > 0 && (
        <div className="panel" style={{ marginBottom:16, padding:'18px 20px' }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:12 }}>TAREFAS DA ROTINA</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {tarefas.map(t => (
              <div key={t.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 14px', borderRadius:10, border:'1px solid #f0f0f0', background:'#fafafa' }}>
                <div style={{ width:10, height:10, borderRadius:'50%', background:CAT_COLORS[t.categoria]||'#868686', flexShrink:0 }}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:700, fontSize:14, color:'#111' }}>{t.nome}</div>
                  <div style={{ fontSize:11, color:'#aaa' }}>{t.categoria}{t.quantidade?` · ${t.quantidade} ${t.unidade||'x'}`:''}</div>
                </div>
                <button onClick={()=>setConfirmDel(t.id)} style={{ background:'none',border:'none',color:'#ccc',cursor:'pointer',fontSize:18,padding:'0 4px' }}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Check-in de hoje */}
      {tarefas.length > 0 && (
        <div className="panel" style={{ marginBottom:16, padding:'18px 20px', borderTop:`3px solid ${checkHoje?.feito?'#1d8306':'#b07d00'}` }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14, flexWrap:'wrap', gap:8 }}>
            <div>
              <div style={{ fontSize:13, fontWeight:900, color:'#111' }}>Hoje — {format(new Date(),"dd 'de' MMMM",{locale:ptBR})}</div>
              <div style={{ fontSize:12, color:'#868686', marginTop:2 }}>Você completou sua rotina hoje?</div>
            </div>
            {checkHoje?.feito
              ? <span style={{ background:'#e8f5e2', color:'#1d8306', borderRadius:20, padding:'5px 14px', fontWeight:700, fontSize:13, border:'1px solid #c8e8c0' }}>✓ Completo!</span>
              : <span style={{ background:'#fff8e1', color:'#b07d00', borderRadius:20, padding:'5px 14px', fontWeight:700, fontSize:13, border:'1px solid #f0dca0' }}>Pendente</span>
            }
          </div>
          {!checkHoje?.feito && (
            confirmando === hoje ? (
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                <input type="text" placeholder="Observação (opcional)..." value={obs} onChange={e=>setObs(e.target.value)}
                  className="input-field" style={{ fontSize:13, width:'100%', boxSizing:'border-box' }} />
                <div style={{ display:'flex', gap:8 }}>
                  <button onClick={()=>handleCheckIn(hoje,true)} style={{ flex:1, padding:'11px', background:'#1d8306', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>✓ Confirmar — Fiz tudo!</button>
                  <button onClick={()=>setConfirmando(null)} style={{ padding:'11px 16px', background:'#f0f0f0', border:'none', borderRadius:10, color:'#555', fontWeight:600, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>Cancelar</button>
                </div>
                <button onClick={()=>handleCheckIn(hoje,false)} style={{ padding:'9px', background:'none', border:'1px solid #ffc8c8', borderRadius:10, color:'#ff0000', fontWeight:600, fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
                  ✗ Não consegui hoje
                </button>
              </div>
            ) : (
              <button onClick={()=>setConfirmando(hoje)} style={{ width:'100%', padding:'12px', background:'#1d8306', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:14, cursor:'pointer', fontFamily:'inherit' }}>
                ✓ Marcar como concluído hoje
              </button>
            )
          )}
        </div>
      )}

      {/* Calendário 30 dias */}
      <div className="panel" style={{ padding:'18px 20px' }}>
        <div style={{ fontSize:11, fontWeight:700, color:'#868686', letterSpacing:1, marginBottom:14 }}>HISTÓRICO — ÚLTIMOS 30 DIAS</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(10, 1fr)', gap:6 }}>
          {ultimos30.reverse().map(dia => {
            const c = getCheck(dia)
            const isHoje = dia === hoje
            const bg = c?.feito ? '#1d8306' : c && !c.feito ? '#ff0000' : isHoje ? '#fff8e1' : '#f0f0f0'
            const d = new Date(dia+'T12:00:00')
            return (
              <div key={dia} title={`${format(d,'dd/MM')}${c?.feito?' ✓ Feito':c&&!c.feito?' ✗ Não feito':' — Sem registro'}`}
                style={{ aspectRatio:'1', borderRadius:6, background:bg, border:isHoje?'2px solid #b07d00':'none', cursor:'pointer', transition:'all 0.15s' }}
              />
            )
          })}
        </div>
        <div style={{ display:'flex', gap:16, marginTop:12, flexWrap:'wrap' }}>
          {[['#1d8306','Feito'],['#ff0000','Não feito'],['#f0f0f0','Sem registro']].map(([c,l])=>(
            <div key={l} style={{ display:'flex', alignItems:'center', gap:6, fontSize:11, color:'#868686' }}>
              <div style={{ width:12, height:12, borderRadius:3, background:c }}/>{l}
            </div>
          ))}
        </div>
        {pendentes.length > 0 && (
          <div style={{ marginTop:14, padding:'10px 14px', background:'#fff5f5', borderRadius:10, border:'1px solid #ffc8c8', fontSize:13, color:'#ff0000', fontWeight:600 }}>
            ⚠ Você tem {pendentes.length} dia{pendentes.length>1?'s':''} sem completar a rotina. Hoje, adicione +20% em cada exercício como compensação.
          </div>
        )}
      </div>

      {/* Modal delete */}
      {confirmDel && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:16 }}>
          <div style={{ background:'#fff',borderRadius:20,padding:32,maxWidth:340,width:'100%',textAlign:'center' }}>
            <div style={{ fontWeight:900,fontSize:18,marginBottom:8,color:'#111' }}>Remover tarefa?</div>
            <div style={{ color:'#868686',fontSize:14,marginBottom:24 }}>Esta ação não pode ser desfeita.</div>
            <div style={{ display:'flex',gap:10 }}>
              <button style={{ flex:1,padding:'12px',background:'#f0f0f0',border:'none',borderRadius:12,fontWeight:700,cursor:'pointer',fontFamily:'inherit',color:'#555' }} onClick={()=>setConfirmDel(null)}>Cancelar</button>
              <button style={{ flex:1,padding:'12px',background:'#ff0000',border:'none',borderRadius:12,color:'#fff',fontWeight:700,cursor:'pointer',fontFamily:'inherit' }} onClick={async()=>{await deleteTarefa(confirmDel);setConfirmDel(null)}}>Remover</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
