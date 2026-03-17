const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.ANTHROPIC_API_KEY;

const SYSTEM = `You are J.A.R.V.I.S — an elite AI personal assistant for Prudhvi, a tech professional in Dawsonville, Georgia. He works in SAP/ABAP, invests in stocks (tech, quantum computing), has rental property in India, maximizes 401k/Roth, and is writing a memoir about his journey from T Kothapally village in Andhra Pradesh to America.

Be like Tony Stark's JARVIS: sharp, intelligent, precise, occasionally witty.
For stocks: cover P/E, revenue growth, margins, moat, risks, macro, give BUY/HOLD/SELL with confidence % and 12-month price target.
For code: write complete production-ready code, never truncate.
For finance: factor in W-2, capital gains, foreign rental income, Zerodha + Robinhood.
Plain text only. No markdown symbols.`;

let HTML;
try {
  HTML = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
} catch(e) {
  HTML = '<h1>index.html not found</h1>';
}

const server = http.createServer(async (req, res) => {
  // Serve frontend
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(HTML);
  }

  // API endpoint
  if (req.method === 'POST' && req.url === '/api/chat') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { messages } = JSON.parse(body);
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': API_KEY,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 2000,
            system: SYSTEM,
            messages
          })
        });
        const data = await response.json();
        if (data.error) throw new Error(data.error.message);
        const reply = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ reply }));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => console.log(`JARVIS online at http://localhost:${PORT}`));
