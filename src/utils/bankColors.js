export const DEFAULT_BANK_COLORS = {
  'Bradesco':         '#c60d45',
  'Nubank':           '#820ad1',
  'Inter':            '#ff6200',
  'Itaú':             '#e05500',
  'C6 Bank':          '#1a1a1a',
  'Banco do Brasil':  '#f9c300',
  'Sicoob':           '#006341',
  'BTG Pactual':      '#002060',
  'Caixa Econômica':  '#0070af',
}

export function getBankColor(bankName) {
  try {
    const saved = JSON.parse(localStorage.getItem('userBanks') || '[]')
    const found = saved.find(b => b.name === bankName)
    if (found) return found.color
  } catch(e) {}
  return DEFAULT_BANK_COLORS[bankName] || '#868686'
}
