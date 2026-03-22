import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { auth } from './firebase'
import { useAuthState } from './hooks/useAuthState'
import Login from './pages/Login'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import Movimentacoes from './pages/Movimentacoes'
import Extrato from './pages/Extrato'
import Analisar from './pages/Analisar'
import Graficos from './pages/Graficos'
import Receitas from './pages/Receitas'
import Despesas from './pages/Despesas'
import Custos from './pages/Custos'
import Investimentos from './pages/Investimentos'
import Metas from './pages/Metas'
import Acoes from './pages/Acoes'
import Lembretes from './pages/Lembretes'
import Niveis from './pages/Niveis'
import Ponto from './pages/Ponto'
import PontoDashboard from './pages/PontoDashboard'
import PontoRegistros from './pages/PontoRegistros'
import Rotina from './pages/Rotina'

export default function App() {
  const { user, loading } = useAuthState(auth)
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#111', color:'#fff', fontSize:20 }}>
      Carregando...
    </div>
  )
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
        <Route path="/" element={user ? <Layout user={user} /> : <Navigate to="/login" />}>
          <Route index element={<Inicio />} />
          <Route path="movimentacoes" element={<Movimentacoes />} />
          <Route path="graficos" element={<Graficos />} />
          <Route path="analisar" element={<Analisar />} />
          <Route path="extrato" element={<Extrato />} />
          <Route path="receitas" element={<Receitas />} />
          <Route path="despesas" element={<Despesas />} />
          <Route path="custos" element={<Custos />} />
          <Route path="investimentos" element={<Investimentos />} />
          <Route path="metas" element={<Metas />} />
          <Route path="acoes" element={<Acoes />} />
          <Route path="lembretes" element={<Lembretes />} />
          <Route path="niveis" element={<Niveis />} />
          <Route path="ponto" element={<Ponto />} />
          <Route path="ponto/dashboard" element={<PontoDashboard />} />
          <Route path="ponto/registros" element={<PontoRegistros />} />
          <Route path="rotina" element={<Rotina />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
