export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { objetivo } = req.body
  if (!objetivo) return res.status(400).json({ error: 'Objetivo obrigatório' })

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'API key não configurada no servidor' })

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `Coach de alta performance. Responda APENAS com JSON válido, sem markdown:
{"tarefas":[{"id":"t1","nome":"Nome curto","cat":"Físico|Mental|Negócio|Estudo|Financeiro|Saúde","tempo":"15min","dica":"Dica de 1 linha"}],"mensagem":"Frase motivacional"}
Regras: 7 tarefas exatas. Distribua: Físico 1-2, Mental 1, Negócio/Estudo 2-3, Financeiro 1, Saúde 1. Nomes curtos (max 4 palavras). Tarefas concretas e executáveis.`,
        messages: [{ role: 'user', content: `Objetivo: ${objetivo}\nCrie minha rotina diária personalizada.` }]
      })
    })

    const data = await response.json()
    const text = (data.content?.[0]?.text || '').replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(text)
    res.status(200).json(parsed)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}
