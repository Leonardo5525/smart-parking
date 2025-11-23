let vagas = Array(8).fill(0); // 0 = livre, 1 = ocupada
let ultimaAtualizacao = null;

export default async function handler(req, res) {
  if (req.method === 'POST') {
    let data = req.body;

    // algumas vezes o Vercel entrega string
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch (err) {
        return res.status(400).json({ status: 'erro', msg: 'JSON inválido' });
      }
    }

    // nova lista de vagas (começa tudo livre)
    let novasVagas = Array(8).fill(0);

    if (Array.isArray(data.detalhes)) {
      // caso ideal: ESP mandou os 8 valores
      data.detalhes.slice(0, 8).forEach((v, i) => {
        novasVagas[i] = v ? 1 : 0;
      });
    } else if (typeof data.vagas_ocupadas === 'number') {
      // ESP mandou só o total -> vamos marcar as N primeiras como ocupadas
      const ocupadas = Math.min(8, data.vagas_ocupadas);
      for (let i = 0; i < ocupadas; i++) {
        novasVagas[i] = 1;
      }
    } else {
      // não veio nada útil, mantém o estado anterior
      novasVagas = vagas;
    }

    vagas = novasVagas;
    ultimaAtualizacao = new Date().toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
    });

    return res.status(200).json({ status: 'ok', recebido: data, vagas });
  }

  // se pedir JSON direto (usado pelo front separado)
  if (req.query && req.query.json === 'true') {
    return res.status(200).json({ vagas, ultima: ultimaAtualizacao });
  }

  // Página HTML Simples
  const html = `
  <!doctype html>
  <html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <title>Estacionamento Inteligente IoT</title>
    <style>
      body { font-family: Arial, sans-serif; background: #f4f4f4; text-align: center; padding: 40px; }
      h1 { color: #333; }
      .grid {
        display: grid;
        grid-template-columns: repeat(4, 120px);
        grid-gap: 20px;
        justify-content: center;
        margin-top: 40px;
      }
      .vaga {
        width: 120px;
        height: 160px;
        border-radius: 10px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        color: white;
        font-size: 20px;
      }
      .livre { background-color: #28a745; }
      .ocupada { background-color: #dc3545; }
      footer { margin-top: 40px; color: #555; }
      .timestamp { font-size: 14px; margin-top: 10px; color: #777; }
    </style>
  </head>
  <body>
    <h1>Mapa de Estacionamento</h1>
    <div class="grid">
      ${vagas
        .map(
          (v, i) =>
            `<div class="vaga ${v === 1 ? 'ocupada' : 'livre'}">${i + 1}</div>`
        )
        .join('')}
    </div>
    <div class="timestamp">
      Última atualização: ${ultimaAtualizacao || 'Aguardando dados...'}
    </div>
    <footer>
      <p>API hospedada no Vercel | Sistema IoT ESP32</p>
    </footer>
  </body>
  </html>`;

  res.setHeader('Content-Type', 'text/html');
  res.status(200).send(html);
}
