// api/email-diario.js — Vercel Serverless Function
// Chamada pelo cron diário ou manualmente pelo usuário
// Gera e-mail personalizado com IA baseado no patamar do usuário

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email, nome, nivel, patamarNome, patamarIdx, pendencias, receitas, despesas, invest, streak } = req.body

  if (!email || !nome) return res.status(400).json({ error: 'email e nome são obrigatórios' })

  try {
    // 1. Gera conteúdo do e-mail com Claude
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 800,
        system: `Você é um coach financeiro e de vida motivacional. Escreva e-mails diários personalizados, diretos e inspiradores. 
Retorne APENAS JSON: {"assunto":"...","titulo":"...","mensagem":"...","dica_do_dia":"...","acao_hoje":"..."}
- assunto: linha de assunto do e-mail (max 60 chars, urgente e motivacional)
- titulo: saudação personalizada
- mensagem: parágrafo motivacional de 3-4 linhas focado no patamar atual
- dica_do_dia: 1 ação financeira ou pessoal específica para hoje
- acao_hoje: frase de call-to-action curta`,
        messages: [{
          role: 'user',
          content: `Usuário: ${nome}
Nível: ${nivel}/100
Patamar: ${patamarNome} (${patamarIdx+1}/10)
Pendências no patamar: ${pendencias?.length || 0}
Exemplos de pendências: ${pendencias?.slice(0,3).map(p=>p.desc).join(', ') || 'nenhuma'}
Dados financeiros: Receitas R$${receitas||0}, Despesas R$${despesas||0}, Investido R$${invest||0}
Streak de rotina: ${streak||0} dias consecutivos`
        }]
      })
    })

    const claudeData = await claudeRes.json()
    const text = claudeData?.content?.[0]?.text || ''
    const conteudo = JSON.parse(text.replace(/```json|```/g, '').trim())

    // 2. Envia e-mail via Resend
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'Controle Financeiro <noreply@controlefinanceiro.app>',
        to: [email],
        subject: conteudo.assunto,
        html: gerarHTML(nome, nivel, patamarNome, conteudo, pendencias),
      })
    })

    const emailData = await emailRes.json()
    if (!emailRes.ok) throw new Error(emailData?.message || 'Erro ao enviar e-mail')

    return res.status(200).json({ ok: true, id: emailData.id })
  } catch(e) {
    console.error('email-diario error:', e)
    return res.status(500).json({ error: e.message })
  }
}

function gerarHTML(nome, nivel, patamarNome, c, pendencias) {
  const pendHTML = (pendencias||[]).slice(0,5).map(p => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;">
        <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#b07d00;margin-right:10px;"></span>
        <span style="font-size:14px;color:#555;">${p.desc}</span>
      </td>
    </tr>`).join('')

  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:580px;margin:0 auto;padding:20px;">

    <!-- Header -->
    <div style="background:linear-gradient(135deg,#1d8306,#145c04);border-radius:16px 16px 0 0;padding:32px 32px 24px;text-align:center;">
      <div style="font-size:13px;color:rgba(255,255,255,0.7);letter-spacing:2px;text-transform:uppercase;margin-bottom:8px;">Controle Financeiro</div>
      <div style="font-size:24px;font-weight:900;color:#fff;margin-bottom:4px;">${c.titulo}</div>
      <div style="display:inline-block;background:rgba(255,255,255,0.2);border-radius:20px;padding:4px 16px;font-size:13px;color:#fff;margin-top:8px;">
        Nível ${nivel} · ${patamarNome}
      </div>
    </div>

    <!-- Body -->
    <div style="background:#fff;padding:28px 32px;border-left:1px solid #e8e8e8;border-right:1px solid #e8e8e8;">

      <!-- Mensagem -->
      <p style="font-size:15px;color:#333;line-height:1.7;margin:0 0 24px;">${c.mensagem}</p>

      <!-- Dica do dia -->
      <div style="background:#f0faf0;border-left:4px solid #1d8306;border-radius:0 10px 10px 0;padding:16px 20px;margin-bottom:24px;">
        <div style="font-size:11px;font-weight:700;color:#1d8306;letter-spacing:1px;margin-bottom:6px;">DICA DO DIA</div>
        <div style="font-size:14px;color:#333;line-height:1.6;">${c.dica_do_dia}</div>
      </div>

      <!-- Pendências -->
      ${pendencias?.length > 0 ? `
      <div style="margin-bottom:24px;">
        <div style="font-size:11px;font-weight:700;color:#868686;letter-spacing:1px;margin-bottom:12px;">SUAS PENDÊNCIAS NO PATAMAR ${patamarNome.toUpperCase()}</div>
        <table style="width:100%;border-collapse:collapse;">${pendHTML}</table>
      </div>` : ''}

      <!-- CTA -->
      <div style="text-align:center;margin-top:8px;">
        <a href="https://controlefinanceiro-anaemurilo.vercel.app" 
          style="display:inline-block;background:#1d8306;color:#fff;font-weight:700;font-size:15px;padding:14px 36px;border-radius:12px;text-decoration:none;">
          ${c.acao_hoje} →
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="background:#f9f9f9;border:1px solid #e8e8e8;border-top:none;border-radius:0 0 16px 16px;padding:16px 32px;text-align:center;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        Criado por Murilo Rodrigues · Controle Financeiro<br>
        <a href="https://controlefinanceiro-anaemurilo.vercel.app" style="color:#1d8306;text-decoration:none;">controlefinanceiro.app</a>
      </p>
    </div>

  </div>
</body>
</html>`
}
