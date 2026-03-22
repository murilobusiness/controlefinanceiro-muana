export async function exportMonthPDF(transactions, month, userName) {
  const { jsPDF } = await import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
  const doc = new jsPDF()

  const filtered = month ? transactions.filter(t => {
    const d = t.date instanceof Date ? t.date : new Date(t.date)
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === month
  }) : transactions

  const receitas   = filtered.filter(t => t.type === 'Receitas').reduce((s,t) => s+(parseFloat(t.value)||0), 0)
  const despesas   = filtered.filter(t => t.type === 'Despesa').reduce((s,t) => s+(parseFloat(t.value)||0), 0)
  const custos     = filtered.filter(t => t.type === 'Custo').reduce((s,t) => s+(parseFloat(t.value)||0), 0)
  const invest     = filtered.filter(t => t.type === 'Investimento').reduce((s,t) => s+(parseFloat(t.value)||0), 0)
  const saldo      = receitas - despesas - custos - invest

  const fmt = v => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
  const today = new Date().toLocaleDateString('pt-BR')

  doc.setFontSize(20); doc.setFont('helvetica','bold')
  doc.text('Relatório Financeiro', 20, 20)
  doc.setFontSize(11); doc.setFont('helvetica','normal')
  doc.text(`${userName || 'Usuário'} · Gerado em ${today}`, 20, 30)
  if (month) {
    const [y,m] = month.split('-')
    const label = new Date(parseInt(y), parseInt(m)-1).toLocaleString('pt-BR', { month: 'long', year: 'numeric' })
    doc.text(`Período: ${label}`, 20, 40)
  }

  let y = 55
  doc.setFontSize(13); doc.setFont('helvetica','bold')
  doc.text('Resumo', 20, y); y += 10

  doc.setFontSize(11); doc.setFont('helvetica','normal')
  ;[
    ['Receitas', receitas, [29, 131, 6]],
    ['Despesas', -despesas, [255, 0, 0]],
    ['Custos',   -custos,   [176, 125, 0]],
    ['Investimentos', invest, [129, 191, 101]],
    ['Saldo',   saldo,  saldo >= 0 ? [29,131,6] : [255,0,0]],
  ].forEach(([label, val, rgb]) => {
    doc.text(label + ':', 20, y)
    doc.setTextColor(...rgb)
    doc.text(fmt(Math.abs(val)), 80, y)
    doc.setTextColor(0, 0, 0)
    y += 8
  })

  y += 6
  doc.setFontSize(13); doc.setFont('helvetica','bold')
  doc.text('Movimentações', 20, y); y += 10

  doc.setFontSize(10); doc.setFont('helvetica','normal')
  filtered.slice(0, 40).forEach(t => {
    const d = t.date instanceof Date ? t.date : new Date(t.date)
    const dateStr = d.toLocaleDateString('pt-BR')
    const line = `${dateStr}  ${t.type}  ${t.bank}  ${fmt(parseFloat(t.value)||0)}  ${t.descricao||''}`
    doc.text(line.slice(0,90), 20, y)
    y += 6
    if (y > 270) { doc.addPage(); y = 20 }
  })

  const monthStr = month ? month.replace('-','_') : 'completo'
  doc.save(`relatorio_${monthStr}.pdf`)
}
