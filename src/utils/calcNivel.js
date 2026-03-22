// ══════════════════════════════════════════════════════════════
// SISTEMA DE NÍVEIS — FONTE ÚNICA
// 10 patamares × 10 missões = 100 níveis
// Missões automáticas (verificadas por dados) + manuais (marcadas pelo usuário)
// Só avança de patamar quando TODAS as 10 missões do patamar anterior estão feitas
// ══════════════════════════════════════════════════════════════

export const ATRIBUTOS = {
  financeiro: { label:'Financeiro', cor:'#1d8306', bg:'#e8f5e2' },
  fisico:     { label:'Físico',     cor:'#ff6200', bg:'#fff3ee' },
  mental:     { label:'Mental',     cor:'#820ad1', bg:'#f3e8ff' },
  pessoal:    { label:'Pessoal',    cor:'#0070af', bg:'#e0f0ff' },
  negocios:   { label:'Negócios',   cor:'#b07d00', bg:'#fff8e1' },
  saude:      { label:'Saúde',      cor:'#c60d45', bg:'#fff0f5' },
}

// Missões manuais salvas em localStorage: { [id]: true }
function getManuais() {
  try { return JSON.parse(localStorage.getItem('missoes_manuais') || '{}') } catch(e) { return {} }
}
export function marcarManual(id, valor) {
  const m = getManuais()
  if (valor) m[id] = true; else delete m[id]
  localStorage.setItem('missoes_manuais', JSON.stringify(m))
}
export function getMissaoManual(id) {
  return !!getManuais()[id]
}

export function calcNivelGlobal(transactions, goals) {
  const now     = new Date()
  const manuais = getManuais()

  // ── Métricas automáticas ──
  const diasReg = new Set(transactions.map(t => {
    const d = t.date instanceof Date ? t.date : new Date(t.date)
    return d.toISOString().split('T')[0]
  }))
  const bancos = new Set(transactions.map(t => t.bank).filter(Boolean))

  let mesesPos = 0
  for (let i = 1; i <= 24; i++) {
    const target = new Date(now.getFullYear(), now.getMonth()-i, 1)
    const key = `${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,'0')}`
    const mo  = transactions.filter(t => {
      const d = t.date instanceof Date ? t.date : new Date(t.date)
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === key
    })
    if (!mo.length) continue
    const r = mo.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    const d = mo.filter(t=>t.type!=='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
    if (r > d && r > 0) mesesPos++
  }

  const inv      = transactions.filter(t=>t.type==='Investimento').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
  const receitas = transactions.filter(t=>t.type==='Receitas').reduce((s,t)=>s+(parseFloat(t.value)||0),0)
  const metas    = (goals||[]).filter(g=>g.tipo!=='conquista')
  const metasOK  = (goals||[]).filter(g=>g.concluida&&g.tipo!=='conquista').length
  const conquN   = (goals||[]).filter(g=>g.tipo==='conquista').length

  // Helpers
  const auto = (feito, prog, total, money) => ({ auto:true, feito, prog, total, money })
  const manual = (id) => ({ auto:false, feito:!!manuais[id], prog:manuais[id]?1:0, total:1 })

  const MISSOES = [
    // ═══════════════════════════════════════════════
    // PATAMAR 1 — CONSCIÊNCIA (Níveis 1–10)
    // Sair do piloto automático e começar a se enxergar
    // ═══════════════════════════════════════════════
    { id:'p1_1', p:0, tipo:'financeiro', desc:'Registrar sua primeira movimentação financeira',
      ...auto(transactions.length>=1, Math.min(1,transactions.length), 1) },
    { id:'p1_2', p:0, tipo:'financeiro', desc:'Cadastrar seu banco principal na plataforma',
      ...auto(bancos.size>=1, Math.min(1,bancos.size), 1) },
    { id:'p1_3', p:0, tipo:'financeiro', desc:'Criar sua primeira meta financeira',
      ...auto(metas.length>=1, Math.min(1,metas.length), 1) },
    { id:'p1_4', p:0, tipo:'mental', desc:'Escrever no papel: qual é sua situação financeira real hoje?',
      ...manual('p1_4'), dica:'Honestidade total. Anote dívidas, gastos, renda e o que sobra.' },
    { id:'p1_5', p:0, tipo:'pessoal', desc:'Definir 3 objetivos pessoais para os próximos 12 meses',
      ...manual('p1_5'), dica:'Um financeiro, um pessoal e um de saúde/físico.' },
    { id:'p1_6', p:0, tipo:'saude', desc:'Estabelecer um horário fixo para dormir e acordar',
      ...manual('p1_6'), dica:'A disciplina começa no sono. Sem consistência aqui, nada funciona.' },
    { id:'p1_7', p:0, tipo:'fisico', desc:'Praticar pelo menos 20 minutos de atividade física por 7 dias',
      ...manual('p1_7'), dica:'Não precisa ser academia. Caminhada, flexões em casa — o que importa é mover o corpo.' },
    { id:'p1_8', p:0, tipo:'mental', desc:'Ler o primeiro livro de desenvolvimento pessoal ou finanças',
      ...manual('p1_8'), dica:'Sugestão: Pai Rico Pai Pobre, O Homem Mais Rico da Babilônia ou Mindset.' },
    { id:'p1_9', p:0, tipo:'financeiro', desc:'Ter pelo menos 1 mês com saldo positivo (receitas > saídas)',
      ...auto(mesesPos>=1, mesesPos, 1) },
    { id:'p1_10', p:0, tipo:'pessoal', desc:'Registrar sua primeira conquista de vida na plataforma',
      ...auto(conquN>=1, Math.min(1,conquN), 1) },

    // ═══════════════════════════════════════════════
    // PATAMAR 2 — CONTROLE (Níveis 11–20)
    // Parar de viver no limite e assumir o controle
    // ═══════════════════════════════════════════════
    { id:'p2_1', p:1, tipo:'financeiro', desc:'Ter saldo positivo em 3 meses consecutivos',
      ...auto(mesesPos>=3, mesesPos, 3) },
    { id:'p2_2', p:1, tipo:'financeiro', desc:'Fazer o primeiro investimento (qualquer valor)',
      ...auto(inv>0, inv>0?1:0, 1) },
    { id:'p2_3', p:1, tipo:'fisico', desc:'Criar uma rotina de treino consistente por 21 dias',
      ...manual('p2_3'), dica:'3–5x por semana. Musculação, corrida ou qualquer treino estruturado.' },
    { id:'p2_4', p:1, tipo:'mental', desc:'Eliminar 1 hábito tóxico da sua vida (redes sociais excessivas, jogo, álcool etc.)',
      ...manual('p2_4'), dica:'Escolha o que mais te drena energia e corte por 30 dias. Observe a diferença.' },
    { id:'p2_5', p:1, tipo:'negocios', desc:'Aprender uma habilidade nova que gera valor no mercado',
      ...manual('p2_5'), dica:'Copywriting, vendas, programação, design, gestão — algo que people pay for.' },
    { id:'p2_6', p:1, tipo:'pessoal', desc:'Construir uma rede de pelo menos 5 pessoas positivas e ambiciosas',
      ...manual('p2_6'), dica:'Você é a média das pessoas com quem passa mais tempo. Escolha com intenção.' },
    { id:'p2_7', p:1, tipo:'saude', desc:'Melhorar a alimentação: cortar ultrapracessados por 30 dias',
      ...manual('p2_7'), dica:'Não precisa ser dieta extrema. Menos lixo industrializado já transforma.' },
    { id:'p2_8', p:1, tipo:'financeiro', desc:'Acumular R$ 1.000 em investimentos',
      ...auto(inv>=1000, Math.min(inv,1000), 1000, true) },
    { id:'p2_9', p:1, tipo:'mental', desc:'Desenvolver uma prática diária de foco (meditação, journaling ou leitura)',
      ...manual('p2_9'), dica:'10–20 minutos por dia. Consistência beats intensity.' },
    { id:'p2_10', p:1, tipo:'pessoal', desc:'Concluir sua primeira meta financeira na plataforma',
      ...auto(metasOK>=1, metasOK, 1) },

    // ═══════════════════════════════════════════════
    // PATAMAR 3 — RESERVA (Níveis 21–30)
    // Construir segurança e começar a pensar em ativos
    // ═══════════════════════════════════════════════
    { id:'p3_1', p:2, tipo:'financeiro', desc:'Acumular R$ 5.000 em investimentos',
      ...auto(inv>=5000, Math.min(inv,5000), 5000, true) },
    { id:'p3_2', p:2, tipo:'financeiro', desc:'Ter saldo positivo em 6 meses',
      ...auto(mesesPos>=6, mesesPos, 6) },
    { id:'p3_3', p:2, tipo:'fisico', desc:'Atingir uma composição corporal saudável (peso/gordura em dia)',
      ...manual('p3_3'), dica:'Não é estética — é saúde. Corpo forte, mente forte.' },
    { id:'p3_4', p:2, tipo:'negocios', desc:'Ter uma fonte de renda extra além do emprego principal',
      ...manual('p3_4'), dica:'Freelance, venda de produto, serviço, consultoria. Qualquer renda paralela.' },
    { id:'p3_5', p:2, tipo:'mental', desc:'Completar um curso ou certificação relevante para sua área',
      ...manual('p3_5'), dica:'Invista em você. Conhecimento é o ativo que ninguém tira.' },
    { id:'p3_6', p:2, tipo:'saude', desc:'Fazer check-up médico completo e tratar pendências de saúde',
      ...manual('p3_6'), dica:'Prevenção é o melhor investimento. Inclui dentista, médico geral, exames de sangue.' },
    { id:'p3_7', p:2, tipo:'pessoal', desc:'Aprender a dizer não para o que não está alinhado com seus objetivos',
      ...manual('p3_7'), dica:'Cada "sim" desnecessário é um "não" para algo importante. Proteja seu tempo.' },
    { id:'p3_8', p:2, tipo:'financeiro', desc:'Acumular R$ 10.000 em investimentos',
      ...auto(inv>=10000, Math.min(inv,10000), 10000, true) },
    { id:'p3_9', p:2, tipo:'negocios', desc:'Ter uma presença digital profissional (LinkedIn, portfólio ou perfil de negócios)',
      ...manual('p3_9'), dica:'Hoje, quem não aparece online não existe para o mercado.' },
    { id:'p3_10', p:2, tipo:'mental', desc:'Desenvolver resistência mental: completar um desafio difícil de 30 dias',
      ...manual('p3_10'), dica:'30 dias sem álcool, 30 dias de treino diário, 30 dias acordando às 5h — qualquer desafio sério.' },

    // ═══════════════════════════════════════════════
    // PATAMAR 4 — INVESTIDOR (Níveis 31–40)
    // Dinheiro trabalhando, mentalidade de empresário emergindo
    // ═══════════════════════════════════════════════
    { id:'p4_1', p:3, tipo:'financeiro', desc:'Acumular R$ 30.000 em investimentos',
      ...auto(inv>=30000, Math.min(inv,30000), 30000, true) },
    { id:'p4_2', p:3, tipo:'negocios', desc:'Fechar o primeiro contrato ou cliente como prestador de serviço',
      ...manual('p4_2'), dica:'Não importa o valor. Primeiro contrato quebra a barreira mental do empreendedorismo.' },
    { id:'p4_3', p:3, tipo:'fisico', desc:'Completar uma prova, corrida ou competição física',
      ...manual('p4_3'), dica:'5km, 10km, crossfit, natação — qualquer evento que exija preparação.' },
    { id:'p4_4', p:3, tipo:'mental', desc:'Ler 12 livros em 12 meses (1 por mês)',
      ...manual('p4_4'), dica:'Líderes são leitores. Conhecimento acumulado é vantagem competitiva real.' },
    { id:'p4_5', p:3, tipo:'pessoal', desc:'Viajar para um lugar novo e expandir sua visão de mundo',
      ...manual('p4_5'), dica:'Pode ser dentro do país. O objetivo é sair da bolha e ganhar perspectiva.' },
    { id:'p4_6', p:3, tipo:'negocios', desc:'Faturar R$ 5.000 com seu próprio trabalho/produto em 1 mês',
      ...manual('p4_6'), dica:'Não conta salário. Tem que ser renda gerada por você como produtor de valor.' },
    { id:'p4_7', p:3, tipo:'saude', desc:'Estabelecer uma rotina de sono, treino e alimentação por 90 dias',
      ...manual('p4_7'), dica:'90 dias transforma hábito em identidade. Quem você é depende do que você faz todo dia.' },
    { id:'p4_8', p:3, tipo:'financeiro', desc:'Acumular R$ 50.000 em investimentos',
      ...auto(inv>=50000, Math.min(inv,50000), 50000, true) },
    { id:'p4_9', p:3, tipo:'mental', desc:'Desenvolver um círculo de mentoria (ter um mentor ou ser mentorado)',
      ...manual('p4_9'), dica:'Atalhe anos de aprendizado. Encontre alguém 10 anos à frente de você.' },
    { id:'p4_10', p:3, tipo:'pessoal', desc:'Quitar todas as dívidas de consumo (cartão, cheque especial, crédito pessoal)',
      ...manual('p4_10'), dica:'Dívida de consumo é escravidão financeira. Zere antes de construir riqueza.' },

    // ═══════════════════════════════════════════════
    // PATAMAR 5 — MULTIPLICADOR (Níveis 41–50)
    // Múltiplas fontes de renda, primeiro negócio real
    // ═══════════════════════════════════════════════
    { id:'p5_1', p:4, tipo:'financeiro', desc:'Acumular R$ 100.000 em investimentos',
      ...auto(inv>=100000, Math.min(inv,100000), 100000, true) },
    { id:'p5_2', p:4, tipo:'negocios', desc:'Abrir um CNPJ e formalizar seu negócio',
      ...manual('p5_2'), dica:'MEI, ME ou LTDA — o que fizer sentido. Formalidade abre portas.' },
    { id:'p5_3', p:4, tipo:'fisico', desc:'Ter uma rotina de alta performance física: treino + nutrição + recuperação',
      ...manual('p5_3'), dica:'Atletas de elite gerenciam energia. Seu corpo é seu veículo de trabalho.' },
    { id:'p5_4', p:4, tipo:'mental', desc:'Dominar uma habilidade de alto valor: venda, liderança ou negociação',
      ...manual('p5_4'), dica:'Estas são as habilidades que separam quem ganha R$ 5K de quem ganha R$ 50K.' },
    { id:'p5_5', p:4, tipo:'negocios', desc:'Ter 3 fontes de renda simultâneas e ativas',
      ...manual('p5_5'), dica:'Salário/serviço + investimento passivo + produto/negócio.' },
    { id:'p5_6', p:4, tipo:'pessoal', desc:'Construir uma reputação reconhecida na sua área de atuação',
      ...manual('p5_6'), dica:'Escrever, falar, criar conteúdo, dar palestras — visibilidade gera oportunidade.' },
    { id:'p5_7', p:4, tipo:'saude', desc:'Ter um protocolo completo de saúde: exames anuais, médicos especializados',
      ...manual('p5_7'), dica:'Ricos cuidam da saúde preventivamente. Doença é o maior destruidor de riqueza.' },
    { id:'p5_8', p:4, tipo:'financeiro', desc:'Acumular R$ 200.000 em patrimônio total',
      ...auto(inv>=200000, Math.min(inv,200000), 200000, true) },
    { id:'p5_9', p:4, tipo:'negocios', desc:'Contratar ou delegar: parar de fazer tudo sozinho',
      ...manual('p5_9'), dica:'A transição de operador para gestor é o maior salto do empreendedorismo.' },
    { id:'p5_10', p:4, tipo:'mental', desc:'Desenvolver imunidade emocional: lidar bem com rejeição, fracasso e crítica',
      ...manual('p5_10'), dica:'Empreendedores de sucesso ouviram "não" centenas de vezes antes do "sim" que mudou tudo.' },

    // ═══════════════════════════════════════════════
    // PATAMAR 6 — INDEPENDÊNCIA (Níveis 51–60)
    // Renda passiva real, liberdade de escolha
    // ═══════════════════════════════════════════════
    { id:'p6_1', p:5, tipo:'financeiro', desc:'Acumular R$ 400.000 em patrimônio',
      ...auto(inv>=400000, Math.min(inv,400000), 400000, true) },
    { id:'p6_2', p:5, tipo:'negocios', desc:'Ter renda passiva de pelo menos R$ 2.000/mês',
      ...manual('p6_2'), dica:'Dividendos, aluguéis, royalties, produto digital. Dinheiro que entra sem você trabalhar.' },
    { id:'p6_3', p:5, tipo:'fisico', desc:'Manter performance física de atleta: VO2 max, força e flexibilidade acima da média',
      ...manual('p6_3'), dica:'Aos 40, 50, 60 anos você ainda quer ter energia de jovem. Isso se constrói agora.' },
    { id:'p6_4', p:5, tipo:'mental', desc:'Praticar algum esporte ou arte como forma de descompressão e flow',
      ...manual('p6_4'), dica:'Golf, xadrez, piano, surf — atividade que exige foco e oferece descanso mental profundo.' },
    { id:'p6_5', p:5, tipo:'pessoal', desc:'Ter relacionamentos profundos e genuínos — não superficiais',
      ...manual('p6_5'), dica:'Riqueza sem conexão é vazia. Invista em amizades, família e parceria de vida.' },
    { id:'p6_6', p:5, tipo:'negocios', desc:'Empresa funcionando sem depender da sua presença diária',
      ...manual('p6_6'), dica:'Se você tirar 30 dias de férias e a empresa continuar, você construiu algo real.' },
    { id:'p6_7', p:5, tipo:'saude', desc:'Eliminar todos os vícios e comportamentos autossabotadores',
      ...manual('p6_7'), dica:'Álcool excessivo, tabaco, vício digital, comida emocional. Limpe o que drena sua energia.' },
    { id:'p6_8', p:5, tipo:'financeiro', desc:'Acumular R$ 600.000 em patrimônio',
      ...auto(inv>=600000, Math.min(inv,600000), 600000, true) },
    { id:'p6_9', p:5, tipo:'mental', desc:'Ter clareza sobre seu propósito de vida e legado',
      ...manual('p6_9'), dica:'Por que você faz o que faz? Qual impacto quer deixar? Sem propósito, a riqueza é vazia.' },
    { id:'p6_10', p:5, tipo:'pessoal', desc:'Realizar uma viagem internacional de alto padrão',
      ...manual('p6_10'), dica:'Primeira classe, hotel 5 estrelas. Não é luxo vazio — é expansão de mentalidade.' },

    // ═══════════════════════════════════════════════
    // PATAMAR 7 — LIBERDADE (Níveis 61–70)
    // Você trabalha por prazer, não por necessidade
    // ═══════════════════════════════════════════════
    { id:'p7_1', p:6, tipo:'financeiro', desc:'Acumular R$ 1.000.000 em patrimônio (primeiro milhão)',
      ...auto(inv>=1000000, Math.min(inv,1000000), 1000000, true) },
    { id:'p7_2', p:6, tipo:'negocios', desc:'Empresa com faturamento acima de R$ 100.000/mês',
      ...manual('p7_2'), dica:'Neste nível você pensa em sistemas, não em tarefas.' },
    { id:'p7_3', p:6, tipo:'pessoal', desc:'Comprar ou construir a casa dos seus sonhos',
      ...manual('p7_3'), dica:'Casa própria quitada, no bairro certo, do jeito que você sempre quis.' },
    { id:'p7_4', p:6, tipo:'fisico', desc:'Ter um personal trainer, nutricionista e médico do esporte como rotina',
      ...manual('p7_4'), dica:'Alta performance física exige suporte profissional especializado.' },
    { id:'p7_5', p:6, tipo:'mental', desc:'Ter um coach executivo ou psicólogo de alta performance',
      ...manual('p7_5'), dica:'Os maiores líderes do mundo têm coaches. É investimento, não fraqueza.' },
    { id:'p7_6', p:6, tipo:'negocios', desc:'Fechar um contrato ou deal acima de R$ 500.000',
      ...manual('p7_6'), dica:'Um único deal deste tamanho muda o patamar do negócio.' },
    { id:'p7_7', p:6, tipo:'saude', desc:'Ter excelente saúde mental: calmo, focado, sem ansiedade crônica',
      ...manual('p7_7'), dica:'Riqueza externa com turbulência interna não é riqueza de verdade.' },
    { id:'p7_8', p:6, tipo:'financeiro', desc:'Ter renda passiva cobrindo 100% das suas despesas mensais',
      ...manual('p7_8'), dica:'Este é o dia da liberdade financeira real. Trabalho vira escolha.' },
    { id:'p7_9', p:6, tipo:'pessoal', desc:'Ser referência reconhecida na sua área (palestrante, autor ou influenciador)',
      ...manual('p7_9'), dica:'Pessoas te procuram, não o contrário.' },
    { id:'p7_10', p:6, tipo:'negocios', desc:'Ter sócios ou parceiros estratégicos de alto nível',
      ...manual('p7_10'), dica:'Sozinho você vai mais rápido. Com os certos, você vai mais longe.' },

    // ═══════════════════════════════════════════════
    // PATAMAR 8 — EMPREENDEDOR (Níveis 71–80)
    // Impacto real, escala, liderança
    // ═══════════════════════════════════════════════
    { id:'p8_1', p:7, tipo:'financeiro', desc:'Acumular R$ 3.000.000 em patrimônio',
      ...auto(inv>=3000000, Math.min(inv,3000000), 3000000, true) },
    { id:'p8_2', p:7, tipo:'negocios', desc:'Ter uma equipe de 10+ pessoas trabalhando no seu negócio',
      ...manual('p8_2'), dica:'Líder de verdade multiplica pessoas, não tarefas.' },
    { id:'p8_3', p:7, tipo:'pessoal', desc:'Adquirir um segundo imóvel (investimento ou lazer)',
      ...manual('p8_3'), dica:'Casa de campo, apartamento na praia ou imóvel para renda.' },
    { id:'p8_4', p:7, tipo:'fisico', desc:'Competir em algum esporte ou prova de alto nível',
      ...manual('p8_4'), dica:'Maratona, triathlon, bodybuilding, tênis amador — competição forja mentalidade.' },
    { id:'p8_5', p:7, tipo:'mental', desc:'Escrever e publicar um livro ou curso completo',
      ...manual('p8_5'), dica:'Sistematizar e compartilhar conhecimento é o maior multiplicador de legado.' },
    { id:'p8_6', p:7, tipo:'negocios', desc:'Empresa faturando acima de R$ 1.000.000/mês',
      ...manual('p8_6'), dica:'Faturamento de 8 dígitos anuais: bem-vindo ao clube dos empreendedores de elite.' },
    { id:'p8_7', p:7, tipo:'saude', desc:'Ter um protocolo de longevidade: biohacking, exames avançados, suplementação',
      ...manual('p8_7'), dica:'Pessoas de alto nível otimizam o corpo como um instrumento de alta performance.' },
    { id:'p8_8', p:7, tipo:'pessoal', desc:'Viajar o mundo com conforto e frequência (3+ destinos internacionais por ano)',
      ...manual('p8_8'), dica:'Neste nível você coleciona experiências, não apenas posses.' },
    { id:'p8_9', p:7, tipo:'mental', desc:'Desenvolver visão estratégica de 10 anos: onde estará em 2034?',
      ...manual('p8_9'), dica:'Magnatas pensam em décadas, não em meses.' },
    { id:'p8_10', p:7, tipo:'negocios', desc:'Receber uma proposta de aquisição ou investimento no seu negócio',
      ...manual('p8_10'), dica:'Quando outros querem comprar o que você construiu, você provou o valor.' },

    // ═══════════════════════════════════════════════
    // PATAMAR 9 — MAGNITUDE (Níveis 81–90)
    // Fortunas, influência, impacto em escala
    // ═══════════════════════════════════════════════
    { id:'p9_1', p:8, tipo:'financeiro', desc:'Acumular R$ 10.000.000 em patrimônio',
      ...auto(inv>=10000000, Math.min(inv,10000000), 10000000, true) },
    { id:'p9_2', p:8, tipo:'negocios', desc:'Ter um portfólio de empresas ou investimentos diversificados',
      ...manual('p9_2'), dica:'Não depender de um único negócio ou ativo.' },
    { id:'p9_3', p:8, tipo:'pessoal', desc:'Ter uma mansão ou propriedade de alto padrão',
      ...manual('p9_3'), dica:'Não é vaidade — é o símbolo tangível de décadas de trabalho e disciplina.' },
    { id:'p9_4', p:8, tipo:'fisico', desc:'Manter corpo e saúde de alguém 15 anos mais jovem',
      ...manual('p9_4'), dica:'Longevidade com qualidade. Não adianta ter dinheiro e estar doente.' },
    { id:'p9_5', p:8, tipo:'mental', desc:'Ser citado ou entrevistado por veículos de mídia relevantes',
      ...manual('p9_5'), dica:'Influência em escala começa quando a mídia te procura.' },
    { id:'p9_6', p:8, tipo:'negocios', desc:'Fechar deals ou parcerias com líderes de mercado',
      ...manual('p9_6'), dica:'O nível das suas parcerias define o teto do seu negócio.' },
    { id:'p9_7', p:8, tipo:'saude', desc:'Ter paz interior genuína — sem rancor, comparação ou ansiedade',
      ...manual('p9_7'), dica:'Riqueza real inclui paz. Sem isso, o dinheiro é apenas anestesia.' },
    { id:'p9_8', p:8, tipo:'pessoal', desc:'Impactar positivamente pelo menos 1.000 pessoas de forma direta',
      ...manual('p9_8'), dica:'Mentorias, programas, projetos sociais, conteúdo — deixar marcas em vidas.' },
    { id:'p9_9', p:8, tipo:'negocios', desc:'Empresa ou portfólio valendo R$ 20 milhões ou mais',
      ...manual('p9_9'), dica:'Valor de empresa ≠ faturamento. É múltiplo, lucro, ativos e posição de mercado.' },
    { id:'p9_10', p:8, tipo:'mental', desc:'Desenvolver sabedoria: saber quando agir, quando esperar e quando largar',
      ...manual('p9_10'), dica:'A virtude mais rara entre os ricos: saber o suficiente.' },

    // ═══════════════════════════════════════════════
    // PATAMAR 10 — LEGADO (Níveis 91–100)
    // Magnata. Seu nome dura gerações.
    // ═══════════════════════════════════════════════
    { id:'p10_1', p:9, tipo:'financeiro', desc:'Acumular R$ 20.000.000 em patrimônio',
      ...auto(inv>=20000000, Math.min(inv,20000000), 20000000, true) },
    { id:'p10_2', p:9, tipo:'negocios', desc:'Ter um grupo de empresas consolidado',
      ...manual('p10_2'), dica:'Holding, subsidiárias, portfólio. Você é um conglomerado, não uma empresa.' },
    { id:'p10_3', p:9, tipo:'pessoal', desc:'Comprar ou ter um avião, helicóptero ou iate (símbolo de magnitude)',
      ...manual('p10_3'), dica:'Não é sobre o bem em si — é sobre o estilo de vida que você construiu.' },
    { id:'p10_4', p:9, tipo:'fisico', desc:'Ter corpo e saúde que desafiam a idade — aparentar décadas menos',
      ...manual('p10_4'), dica:'Com recursos, saúde é uma escolha. Faça a escolha certa.' },
    { id:'p10_5', p:9, tipo:'mental', desc:'Ser reconhecido internacionalmente na sua área de expertise',
      ...manual('p10_5'), dica:'Seu nome vale mais que qualquer empresa que você possua.' },
    { id:'p10_6', p:9, tipo:'negocios', desc:'Criar uma fundação, instituto ou iniciativa de impacto social',
      ...manual('p10_6'), dica:'Magnatas devolvem. Bezos, Buffett, Gates — todos têm fundações.' },
    { id:'p10_7', p:9, tipo:'pessoal', desc:'Ter uma família estruturada e filhos com educação de excelência',
      ...manual('p10_7'), dica:'Legado não é só dinheiro. É valor, educação e cultura transmitidos.' },
    { id:'p10_8', p:9, tipo:'saude', desc:'Chegar aos 70 anos com saúde, lucidez e vitalidade plena',
      ...manual('p10_8'), dica:'Construir para durar. A riqueza tem que ser vivida, não só acumulada.' },
    { id:'p10_9', p:9, tipo:'negocios', desc:'Ter acesso a líderes mundiais, presidentes ou CEOs globais',
      ...manual('p10_9'), dica:'Seu círculo define seu acesso. Seu acesso define seu impacto.' },
    { id:'p10_10', p:9, tipo:'pessoal', desc:'Nível 100 — Legado completo: nome gravado na história',
      ...manual('p10_10'), dica:'Você chegou onde pouquíssimos chegaram. Agora, o legado é eterno.' },
  ]

  // ── Cálculo do nível com gate por patamar ──
  let missoesConcluidas = 0
  let patamarAtual = 0

  for (let p = 0; p <= 9; p++) {
    const mp     = MISSOES.filter(m => m.p === p)
    const feitas = mp.filter(m => m.feito).length
    if (p === 0) {
      missoesConcluidas += feitas
      patamarAtual = 0
      if (feitas < 10) break
    } else {
      const anteriorCompleto = MISSOES.filter(m => m.p === p-1).every(m => m.feito)
      if (!anteriorCompleto) break
      missoesConcluidas += feitas
      patamarAtual = p
      if (feitas < 10) break
    }
  }

  const nivel = Math.min(100, Math.max(1, missoesConcluidas))

  const missoesPatAtual = MISSOES.filter(m => m.p === patamarAtual)
  const feitasPatAtual  = missoesPatAtual.filter(m => m.feito).length
  let xpFrac = 0
  missoesPatAtual.filter(m => !m.feito).forEach(m => {
    if (m.total > 1 && m.prog > 0) xpFrac += (m.prog / m.total) * 0.5
  })

  const NOMES = ['Consciência','Controle','Reserva','Investidor','Multiplicador','Independência','Liberdade','Empreendedor','Magnitude','Legado']

  return {
    nivel,
    xp: Math.round((feitasPatAtual + xpFrac) * 10) / 10,
    xpMax: 10,
    patamarIdx: patamarAtual,
    patamarNome: NOMES[patamarAtual],
    missoes: MISSOES,
    diasComRegistro: diasReg.size,
    mesesPositivos: mesesPos,
    inv,
    metasOK,
    conquistas: conquN,
  }
}
