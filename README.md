# 💰 Controle Financeiro Pessoal

Plataforma de controle financeiro com login Google, Firebase Firestore e deploy na Vercel.

---

## 🚀 PASSO A PASSO DE CONFIGURAÇÃO

### 1. FIREBASE — Criar o projeto

1. Acesse **https://console.firebase.google.com**
2. Clique em **"Adicionar projeto"** → dê um nome (ex: `meu-financeiro`)
3. Siga os passos e crie o projeto

#### Ativar Autenticação Google:
- No menu lateral: **Authentication → Sign-in method**
- Ative **Google** → salve

#### Criar Firestore Database:
- No menu lateral: **Firestore Database → Criar banco de dados**
- Escolha **"Modo de produção"** → selecione região (ex: `southamerica-east1`)

#### Regras do Firestore (copie e cole):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /transactions/{doc} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.uid;
      allow create: if request.auth != null && request.auth.uid == request.resource.data.uid;
    }
  }
}
```

#### Pegar as credenciais:
- **Configurações do projeto (⚙️) → Seus apps → Web → Registrar app**
- Copie o objeto `firebaseConfig`

### 2. EDITAR O ARQUIVO `src/firebase.js`

Substitua os valores no arquivo `src/firebase.js`:

```js
const firebaseConfig = {
  apiKey: "SUA_API_KEY_AQUI",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto-id",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
}
```

### 3. INSTALAR E TESTAR LOCALMENTE

```bash
npm install
npm run dev
```
Acesse **http://localhost:5173**

### 4. DEPLOY NA VERCEL

#### Opção A — Via GitHub (recomendado):
1. Suba o projeto para um repositório no **GitHub**
2. Acesse **https://vercel.com** → faça login com GitHub
3. Clique **"Add New Project"** → selecione o repositório
4. Deixe as configurações padrão (Vite é detectado automaticamente)
5. Clique **Deploy** ✅

#### Opção B — Via CLI:
```bash
npm install -g vercel
vercel login
vercel --prod
```

#### Adicionar domínio autorizado no Firebase:
Após o deploy, copie a URL da Vercel (ex: `meu-financeiro.vercel.app`) e adicione em:
- Firebase Console → Authentication → Settings → **Authorized domains**

---

## 📱 FUNCIONALIDADES

| Tela | Descrição |
|------|-----------|
| **Login** | Entrada com conta Google |
| **Movimentar** | Registrar receitas, despesas, investimentos e custos por banco |
| **Extrato** | Histórico com filtros de mês, banco e tipo + exportar XLS |
| **Gráficos** | Pizza por categoria, pizza por banco, barra mensal |
| **Analisar** | Score de saúde financeira, insights e regra 50/30/20 |

## 🎨 CORES DOS BANCOS
- **Bradesco**: #c60d45 (vermelho)
- **Nubank**: #820ad1 (roxo)
- **Inter / Itaú**: #ff6200 (laranja)

---

## ❓ DÚVIDAS FREQUENTES

**Erro de domínio não autorizado no login Google?**
→ Adicione seu domínio em Firebase → Authentication → Authorized domains

**Os dados não aparecem?**
→ Verifique as regras do Firestore e se o uid está correto

**Quero adicionar mais bancos?**
→ Edite o array `BANKS` nos arquivos `Movimentar.jsx` e `Extrato.jsx`
