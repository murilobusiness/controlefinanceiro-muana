import React, { useState } from 'react'
import {
  signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail,
  updateProfile, OAuthProvider
} from 'firebase/auth'
import { auth, googleProvider } from '../firebase'

const appleProvider = new OAuthProvider('apple.com')
appleProvider.addScope('email')
appleProvider.addScope('name')

export default function Login() {
  const [tab, setTab]               = useState('login')
  const [email, setEmail]           = useState('')
  const [password, setPassword]     = useState('')
  const [name, setName]             = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState(null)
  const [success, setSuccess]       = useState(null)

  async function loginGoogle() {
    setError(null); setLoading(true)
    try { await signInWithPopup(auth, googleProvider) }
    catch(e) { setError(translateError(e.code)) }
    setLoading(false)
  }

  async function loginApple() {
    setError(null); setLoading(true)
    try { await signInWithPopup(auth, appleProvider) }
    catch(e) { setError(translateError(e.code)) }
    setLoading(false)
  }

  async function handleLogin(e) {
    e.preventDefault(); setError(null); setLoading(true)
    try { await signInWithEmailAndPassword(auth, email.trim(), password) }
    catch(e) { setError(translateError(e.code)) }
    setLoading(false)
  }

  async function handleRegister(e) {
    e.preventDefault(); setError(null)
    if (password !== confirmPass) { setError('As senhas não coincidem.'); return }
    if (password.length < 6) { setError('A senha deve ter ao menos 6 caracteres.'); return }
    if (!email.trim()) { setError('Digite um e-mail válido.'); return }
    setLoading(true)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
      if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
    } catch(e) {
      console.error('Register error:', e.code, e.message)
      setError(translateError(e.code))
    }
    setLoading(false)
  }

  async function handleReset(e) {
    e.preventDefault(); setError(null); setSuccess(null)
    if (!email.trim()) { setError('Digite seu e-mail.'); return }
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setSuccess('E-mail enviado! Verifique sua caixa de entrada.')
    } catch(e) { setError(translateError(e.code)) }
    setLoading(false)
  }

  function translateError(code) {
    const map = {
      'auth/user-not-found':        'Usuário não encontrado.',
      'auth/wrong-password':        'Senha incorreta.',
      'auth/email-already-in-use':  'Este e-mail já está em uso.',
      'auth/invalid-email':         'E-mail inválido.',
      'auth/weak-password':         'Senha fraca. Use pelo menos 6 caracteres.',
      'auth/too-many-requests':     'Muitas tentativas. Aguarde um momento.',
      'auth/invalid-credential':    'E-mail ou senha incorretos.',
      'auth/operation-not-allowed': 'Este método de login não está ativado. Ative no Firebase Console.',
      'auth/popup-closed-by-user':  'Login cancelado.',
      'auth/network-request-failed':'Erro de conexão. Verifique sua internet.',
    }
    return map[code] || `Erro: ${code}`
  }

  const inputStyle = {
    width: '100%', padding: '13px 16px',
    background: '#1a1a1a', border: '1.5px solid #2a2a2a',
    borderRadius: 10, color: '#fff', fontSize: 15,
    fontFamily: 'inherit', outline: 'none',
    transition: 'border-color 0.15s', boxSizing: 'border-box',
  }
  const submitBtnStyle = {
    width: '100%', padding: '14px', background: '#1d8306', border: 'none',
    borderRadius: 12, color: '#fff', fontSize: 16, fontWeight: 700,
    cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'inherit', marginTop: 4,
  }

  return (
    <div style={{ minHeight: '100vh', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
      <div className="blob blob-tl" />
      <div className="blob blob-br" />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 480, padding: '0 24px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 30, fontWeight: 900, color: '#fff', marginBottom: 8 }}>
            Organização financeira
          </h1>
          <p style={{ fontSize: 15, color: '#666' }}>A plataforma ideal para controlar a sua vida.</p>
        </div>

        {/* Card */}
        <div style={{ background: '#161616', border: '1px solid #222', borderRadius: 20, padding: '32px 28px 28px', boxShadow: '0 20px 60px rgba(0,0,0,0.4)' }}>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 24, background: '#1a1a1a', borderRadius: 10, padding: 4 }}>
            {[['login','Entrar'], ['register','Criar conta']].map(([t, l]) => (
              <button key={t} onClick={() => { setTab(t); setError(null); setSuccess(null) }} style={{
                flex: 1, padding: '9px 0', border: 'none', borderRadius: 8,
                background: tab === t ? '#fff' : 'transparent',
                color: tab === t ? '#111' : '#666',
                fontWeight: 700, fontSize: 14, cursor: 'pointer',
                transition: 'all 0.15s', fontFamily: 'inherit',
              }}>
                {l}
              </button>
            ))}
          </div>

          {/* Social logins */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {/* Google */}
            <button onClick={loginGoogle} disabled={loading} style={{
              width: '100%', padding: '12px 20px',
              background: '#fff', border: 'none', borderRadius: 30,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              fontSize: 15, fontWeight: 700, cursor: 'pointer',
              transition: 'all 0.15s', fontFamily: 'inherit',
            }}>
              <svg width="20" height="20" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.2l6.7-6.7C35.7 2.3 30.2 0 24 0 14.8 0 6.9 5.4 3 13.3l7.8 6C12.7 13.1 17.9 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17z"/>
                <path fill="#FBBC05" d="M10.8 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.5 10.8l8.3-6.1z"/>
                <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.5-5.8c-2.1 1.4-4.7 2.2-7.7 2.2-6.1 0-11.3-4.1-13.2-9.6l-8.3 6.1C6.9 42.6 14.8 48 24 48z"/>
              </svg>
              Entrar com o Google
            </button>

            {/* Apple */}
            <button onClick={loginApple} disabled={loading} style={{
              width: '100%', padding: '12px 20px',
              background: '#fff', border: 'none', borderRadius: 30,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              fontSize: 15, fontWeight: 700, color: '#111', cursor: 'pointer',
              transition: 'all 0.15s', fontFamily: 'inherit',
            }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="17" height="20" viewBox="0 0 17 20" fill="#111">
                <path d="M14.044 10.48c-.022-2.368 1.934-3.51 2.022-3.566-1.1-1.608-2.812-1.828-3.424-1.852-1.46-.148-2.852.858-3.594.858-.742 0-1.894-.836-3.116-.814-1.598.022-3.07.928-3.896 2.354-1.656 2.882-.426 7.172 1.19 9.514.79 1.146 1.732 2.43 2.972 2.384 1.19-.046 1.642-.77 3.086-.77 1.444 0 1.852.77 3.114.748 1.284-.022 2.094-1.168 2.876-2.32.908-1.326 1.282-2.608 1.304-2.674-.028-.012-2.506-.964-2.534-3.862zm-2.378-7.1c.656-.796 1.1-1.902.978-3.004-.946.038-2.09.63-2.766 1.426-.608.7-1.14 1.822-.996 2.896 1.054.082 2.128-.534 2.784-1.318z"/>
              </svg>
              Entrar com a Apple
            </button>
          </div>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ flex: 1, height: 1, background: '#2a2a2a' }} />
            <span style={{ color: '#444', fontSize: 13 }}>ou com e-mail</span>
            <div style={{ flex: 1, height: 1, background: '#2a2a2a' }} />
          </div>

          {/* LOGIN */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle} />
              <input type="password" placeholder="Senha" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle} />
              <button type="button" onClick={() => { setTab('reset'); setError(null) }}
                style={{ background: 'none', border: 'none', color: '#1d8306', fontSize: 13, cursor: 'pointer', textAlign: 'right', fontFamily: 'inherit', padding: '0 2px' }}>
                Esqueci minha senha
              </button>
              {error && <div style={{ background: '#2a0808', border: '1px solid #ff0000', color: '#ff6b6b', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
              <button type="submit" disabled={loading} style={submitBtnStyle}>
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </form>
          )}

          {/* REGISTER */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="text" placeholder="Seu nome" value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
              <input type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle} autoComplete="username" />
              <input type="password" placeholder="Senha (mín. 6 caracteres)" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle} autoComplete="new-password" />
              <input type="password" placeholder="Confirmar senha" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} required style={inputStyle} autoComplete="new-password" />
              {error && <div style={{ background: '#2a0808', border: '1px solid #ff0000', color: '#ff6b6b', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
              <button type="submit" disabled={loading} style={submitBtnStyle}>
                {loading ? 'Criando conta...' : 'Criar conta'}
              </button>
            </form>
          )}

          {/* RESET */}
          {tab === 'reset' && (
            <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ color: '#666', fontSize: 14 }}>
                Digite seu e-mail e enviaremos um link para redefinir sua senha.
              </p>
              <input type="email" placeholder="Seu e-mail" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle} />
              {error   && <div style={{ background: '#2a0808', border: '1px solid #ff0000', color: '#ff6b6b', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
              {success && <div style={{ background: '#0a2a08', border: '1px solid #1d8306', color: '#81bf65', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>{success}</div>}
              <button type="submit" disabled={loading} style={submitBtnStyle}>
                {loading ? 'Enviando...' : 'Enviar link de recuperação'}
              </button>
              <button type="button" onClick={() => { setTab('login'); setError(null); setSuccess(null) }}
                style={{ background: 'none', border: 'none', color: '#555', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                ← Voltar para o login
              </button>
            </form>
          )}
        </div>

        <p style={{ textAlign: 'center', color: '#333', fontSize: 12, marginTop: 20 }}>
          Seus dados são protegidos pelo Firebase · Controle Financeiro
        </p>
      </div>
    </div>
  )
}
