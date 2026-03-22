import React, { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { calcNivelGlobal } from '../utils/calcNivel'
import { useTransactions } from '../hooks/useTransactions'
import { useGoals } from '../hooks/useGoals'

// ── Calc nível (igual ao Niveis.jsx mas leve) ──

const Icons = {
  home:   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  niveis: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>,
  meta:   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
  mov:    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>,
  ext:    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>,
  graf:   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="12" width="4" height="8"/><rect x="10" y="7" width="4" height="13"/><rect x="17" y="3" width="4" height="17"/></svg>,
  anal:   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  acoes:  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 1 18"/><polyline points="16 7 22 7 22 13"/></svg>,
  invest: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  ponto:  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  rotina: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
}

// Bottom nav: apenas 5 fixos
const BOTTOM_NAV = [
  { label: 'Início',    path: '/',              icon: Icons.home   },
  { label: 'Nível',     path: '/niveis',        icon: Icons.niveis },
  { label: 'Metas',     path: '/metas',         icon: Icons.meta   },
  { label: 'Movim.',    path: '/movimentacoes', icon: Icons.mov    },
  { label: 'Extrato',   path: '/extrato',       icon: Icons.ext    },
  { label: 'Rend.',     path: '/investimentos', icon: Icons.rend   },
]

export default function Layout({ user }) {
  const navigate  = useNavigate()
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [isDark, setIsDark] = useState(true)
  const { transactions } = useTransactions()
  const { goals } = useGoals()
  const nivel = calcNivelGlobal(transactions || [], goals || []).nivel

  useEffect(() => {
    document.body.classList.toggle('theme-light', !isDark)
  }, [isDark])

  function goTo(path) { navigate(path); setDrawerOpen(false) }

  const photo = user?.photoURL

  // Avatar com nível
  const AvatarNivel = ({ size = 36 }) => (
    <div onClick={() => goTo('/niveis')} style={{ position:'relative', cursor:'pointer', flexShrink:0 }}>
      {photo
        ? <img src={photo} alt="avatar" style={{ width:size, height:size, borderRadius:'50%', objectFit:'cover', border:'2px solid #1d8306', display:'block' }} />
        : <div style={{ width:size, height:size, borderRadius:'50%', background:'#1d8306', display:'flex', alignItems:'center', justifyContent:'center', fontSize:size*0.4, fontWeight:900, color:'#fff', border:'2px solid #81bf65' }}>
            {user?.displayName?.[0] || 'U'}
          </div>
      }
      <div style={{ position:'absolute', bottom:-5, left:'50%', transform:'translateX(-50%)', background:'#1d8306', color:'#fff', borderRadius:20, padding:'1px 6px', fontSize:9, fontWeight:900, whiteSpace:'nowrap', lineHeight:1.4 }}>
        Nv.{nivel}
      </div>
    </div>
  )

  return (
    <div style={{ paddingBottom: 70 }}>
      {/* ── NAVBAR ── */}
      <nav className="navbar" style={{ position:'sticky', top:0, zIndex:100 }}>
        {/* Mobile: hamburger */}
        <button className="nav-hamburger" onClick={() => setDrawerOpen(true)}>
          <span/><span/><span/>
        </button>
        {/* Brand — mobile only */}
        <span className="nav-brand" onClick={() => goTo('/')} style={{ cursor:'pointer', userSelect:'none' }}>
          Controle Financeiro
        </span>

        {/* Desktop nav items */}
        <div className="nav-desktop">
          {[
            { label:'Início',        path:'/'              },
            { label:'Meu Nível',     path:'/niveis',       sub:[{ label:'Ponto', path:'/ponto' }] },
            { label:'Rendimentos',   path:'/investimentos' },
            { label:'Movimentações', path:'/movimentacoes' },
            { label:'Metas',         path:'/metas'         },
            { label:'Gráficos',      path:'/graficos'      },
            { label:'Análises',      path:'/analisar'      },
            { label:'Extrato',       path:'/extrato'       },
            { label:'Ações B3',      path:'/acoes'         },
          ].map(item => {
            if (item.label === 'Rendimentos' || item.label === 'Meu Nível') {
              return (
                <div key={item.path} className="nav-dropdown-wrapper">
                  <button className={`nav-item ${pathname===item.path?'active':''}`} onClick={() => goTo(item.path)}>
                    {item.label} <span style={{ fontSize:13, opacity:0.8 }}>▾</span>
                  </button>
                  <div className="nav-dropdown">
                    {item.label === 'Meu Nível' ? [
                      { label:'Ponto', path:'/ponto' },
                      { label:'Dashboard', path:'/ponto/dashboard' },
                      { label:'Registros', path:'/ponto/registros' },
                    ].map(sub => <button key={sub.path} className={`nav-dropdown-item ${pathname===sub.path?'active':''}`} onClick={() => goTo(sub.path)}>{sub.label}</button>)
                    : item.label === 'Rendimentos' ? [
                      { label:'Receitas',      path:'/receitas' },
                      { label:'Investimento',  path:'/investimentos' },
                      { label:'Custo',         path:'/custos' },
                      { label:'Despesa',       path:'/despesas' },
                    ].map(sub => <button key={sub.path} className="nav-dropdown-item" onClick={() => goTo(sub.path)}>{sub.label}</button>)
                    : null}
                  </div>
                </div>
              )
            }
            return (
              <button key={item.path} className={`nav-item ${pathname===item.path?'active':''}`} onClick={() => goTo(item.path)}>
                {item.label}
              </button>
            )
          })}
        </div>

        {/* Right side */}
        <div className="nav-user" style={{ display:'flex', alignItems:'center', gap:10 }}>
          {/* Theme toggle */}
          <button onClick={() => setIsDark(p=>!p)}
            style={{ background:isDark?'#2a2a2a':'#e8e8e8', border:`1px solid ${isDark?'#444':'#ccc'}`, borderRadius:20, padding:'5px 10px', cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', gap:5 }}
            className="nav-theme-btn">
            {isDark
              ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>
              : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            }
            <span style={{ color:isDark?'#aaa':'#555', fontWeight:600 }}>{isDark?'Claro':'Escuro'}</span>
          </button>
          {/* Avatar + nível */}
          <AvatarNivel size={36} />
          <button className="nav-logout" onClick={() => signOut(auth)}>Sair</button>
        </div>
      </nav>

      {/* Mobile overlay */}
      <div className={`mobile-overlay ${drawerOpen?'open':''}`} onClick={() => setDrawerOpen(false)} />

      {/* ── DRAWER MOBILE ── */}
      <div className={`mobile-drawer ${drawerOpen?'open':''}`}>
        <div className="mobile-drawer-header">
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <AvatarNivel size={40} />
            <div>
              <div style={{ fontWeight:900, fontSize:15, color:'#fff' }}>{user?.displayName?.split(' ')[0] || 'Usuário'}</div>
              <div style={{ fontSize:11, color:'#81bf65', fontWeight:700 }}>Nível {nivel}</div>
            </div>
          </div>
          <button className="mobile-drawer-close" onClick={() => setDrawerOpen(false)}>✕</button>
        </div>

        {/* Menus principais */}
        {[
          { label:'Início',         path:'/',              icon: Icons.home   },
          { label:'Meu Nível',      path:'/niveis',        icon: Icons.niveis },
          { label:'Metas',          path:'/metas',         icon: Icons.meta   },
          { label:'Movimentações',  path:'/movimentacoes', icon: Icons.mov    },
          { label:'Gráficos',       path:'/graficos',      icon: Icons.graf   },
          { label:'Extrato',        path:'/extrato',       icon: Icons.ext    },
        ].map(item => (
          <button key={item.path} className={`mobile-nav-item ${pathname===item.path?'active':''}`} onClick={() => goTo(item.path)}>
            <span style={{ width:20, display:'inline-flex', justifyContent:'center', marginRight:10, flexShrink:0 }}>{item.icon}</span>
            {item.label}
          </button>
        ))}

        {/* Seção: Meu Nível (submenu: Ponto) */}
        <div style={{ marginTop:8, paddingTop:8, borderTop:'1px solid #2a2a2a' }}>
          <div style={{ fontSize:11, color:'#555', fontWeight:700, letterSpacing:1, padding:'6px 16px' }}>MEU NÍVEL</div>
          {[
            { label:'Ponto',         path:'/ponto',        icon: Icons.ponto  },
            { label:'Dashboard',     path:'/ponto/dashboard', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg> },
            { label:'Registros',     path:'/ponto/registros', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg> },
            { label:'Rotina Diária', path:'/rotina',          icon: Icons.rotina },
          ].map(item => (
            <button key={item.path} className={`mobile-nav-item ${pathname===item.path?'active':''}`} onClick={() => goTo(item.path)} style={{ paddingLeft:28 }}>
              <span style={{ width:20, display:'inline-flex', justifyContent:'center', marginRight:10, flexShrink:0 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        {/* Seção: Detalhes */}
        <div style={{ marginTop:8, paddingTop:8, borderTop:'1px solid #2a2a2a' }}>
          <div style={{ fontSize:11, color:'#555', fontWeight:700, letterSpacing:1, padding:'6px 16px' }}>DETALHES</div>
          {[
            { label:'Receitas',      path:'/receitas',      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg> },
            { label:'Despesas',      path:'/despesas',      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="5 12 12 19 19 12"/></svg> },
            { label:'Custos',        path:'/custos',        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="8"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> },
            { label:'Investimentos', path:'/investimentos', icon: Icons.invest },
            { label:'Ações B3',      path:'/acoes',         icon: Icons.acoes  },
            { label:'Análises',      path:'/analisar',      icon: Icons.anal   },
          ].map(item => (
            <button key={item.path} className={`mobile-nav-item ${pathname===item.path?'active':''}`} onClick={() => goTo(item.path)}>
              <span style={{ width:20, display:'inline-flex', justifyContent:'center', marginRight:10, flexShrink:0 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop:16 }}>
          <button className="mobile-nav-item" onClick={() => { setIsDark(p=>!p); setDrawerOpen(false) }}>
            {isDark ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/></svg>
                    : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>}
            {isDark ? 'Modo Claro' : 'Modo Escuro'}
          </button>
        </div>
        <div style={{ marginTop:'auto', paddingTop:20, borderTop:'1px solid #333' }}>
          <button className="mobile-nav-item" style={{ color:'#c60d45' }} onClick={() => signOut(auth)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Sair da conta
          </button>
        </div>
      </div>

      <Outlet />

      {/* ── FOOTER ── */}
      <footer style={{ marginTop:32, borderTop:'1px solid #2a2a2a', padding:'20px 24px 16px', textAlign:'center' }}>
        <div style={{ display:'flex', justifyContent:'center', gap:12, marginBottom:12, flexWrap:'wrap' }}>
          {[
            { label:'Instagram', href:'https://instagram.com', icon:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg> },
            { label:'LinkedIn',  href:'https://linkedin.com',  icon:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg> },
            { label:'WhatsApp',  href:'https://wa.me/5511999999999', icon:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg> },
          ].map(s => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
              style={{ display:'flex', alignItems:'center', gap:6, color:'#555', textDecoration:'none', fontSize:13, padding:'6px 14px', border:'1px solid #2a2a2a', borderRadius:20 }}
              onMouseEnter={e=>e.currentTarget.style.borderColor='#1d8306'}
              onMouseLeave={e=>e.currentTarget.style.borderColor='#2a2a2a'}>
              {s.icon} {s.label}
            </a>
          ))}
        </div>
        <div style={{ display:'flex', justifyContent:'center', gap:16, marginBottom:10, flexWrap:'wrap' }}>
          <a href="mailto:contato@controlefinanceiro.app" style={{ fontSize:13, color:'#555', textDecoration:'none', display:'flex', alignItems:'center', gap:6 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            contato@controlefinanceiro.app
          </a>
          <a href="tel:+5511999999999" style={{ fontSize:13, color:'#555', textDecoration:'none', display:'flex', alignItems:'center', gap:6 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.5a2 2 0 0 1 1.72-2.12l2.81-.7a2 2 0 0 1 2.11.45l.92.92a16 16 0 0 0 6-6l-.92-.92a2 2 0 0 1-.45-2.11l.7-2.81A2 2 0 0 1 17.5 2.5h3a2 2 0 0 1 2 2.18z"/></svg>
            (11) 99999-9999
          </a>
        </div>
        <div style={{ fontSize:12, color:'#3a3a3a', fontWeight:600, marginBottom:4 }}>Criado por Murilo Rodrigues</div>
        <div style={{ fontSize:11, color:'#3a3a3a' }}>© {new Date().getFullYear()} Controle Financeiro. Todos os direitos reservados.</div>
        <div style={{ fontSize:11, color:'#333', marginTop:4 }}>Plataforma protegida por direitos autorais. Reprodução proibida sem autorização.</div>
      </footer>

      {/* ── BOTTOM NAV — apenas 5 fixos ── */}
      <nav className="bottom-nav">
        {BOTTOM_NAV.map(item => (
          <button key={item.path} onClick={() => goTo(item.path)}
            className={`bottom-nav-btn ${pathname===item.path?'active':''}`}
            style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:2, background:'none', border:'none', cursor:'pointer', padding:'6px 2px', fontSize:9, fontWeight:pathname===item.path?700:400, fontFamily:'inherit' }}>
            {item.path === '/niveis'
              ? <div style={{ position:'relative' }}>
                  {photo
                    ? <img src={photo} alt="" style={{ width:22, height:22, borderRadius:'50%', objectFit:'cover', border:`1.5px solid ${pathname==='/niveis'?'#1d8306':'#555'}` }}/>
                    : item.icon
                  }
                  <div style={{ position:'absolute', bottom:-4, left:'50%', transform:'translateX(-50%)', background:'#1d8306', color:'#fff', borderRadius:20, padding:'0px 4px', fontSize:7, fontWeight:900, whiteSpace:'nowrap', lineHeight:1.5 }}>
                    {nivel}
                  </div>
                </div>
              : item.icon
            }
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
