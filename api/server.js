const { spawn } = require('child_process');
const http = require('http');

const PORT = 16990;
const TOKEN = 'bf09303c097f6392377683baf2f894f8';

function runCommand(cmd) {
  return new Promise((resolve) => {
    const child = spawn('bash', ['-c', cmd]);
    let stdout = '', stderr = '';
    child.stdout.on('data', d => stdout += d);
    child.stderr.on('data', d => stderr += d);
    child.on('close', code => resolve({ stdout, stderr, code }));
  });
}

async function getStatus() {
  const result = await runCommand('openclaw status --json 2>/dev/null');
  if (result.code === 0) {
    try { return JSON.parse(result.stdout); } catch(e) { return { error: 'Parse error' }; }
  }
  return { error: 'Command failed' };
}

async function getSkills() {
  const result = await runCommand('openclaw skills list --json 2>/dev/null');
  if (result.code === 0) {
    try { return JSON.parse(result.stdout); } catch(e) { return { installed: [] }; }
  }
  return { installed: [] };
}

const routes = {
  '/api/status': getStatus,
  '/api/skills': getSkills,
};

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return; }
  
  const auth = req.headers.authorization;
  if (!auth || auth !== `Bearer ${TOKEN}`) {
    res.writeHead(401); res.end('Unauthorized'); return;
  }
  
  const handler = routes[req.url];
  if (handler) {
    const data = await handler();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  } else {
    res.writeHead(404); res.end('Not found');
  }
});

server.listen(PORT, () => console.log(`API running on ${PORT}`));
