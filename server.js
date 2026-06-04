const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const dataFile = path.join(__dirname, 'data', 'cards.json');

function readCards() {
  const raw = fs.readFileSync(dataFile, 'utf8');
  return JSON.parse(raw);
}

function writeCards(cards) {
  fs.writeFileSync(dataFile, JSON.stringify(cards, null, 2), 'utf8');
}

function sendJSON(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function sendStaticFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });
    req.on('end', () => {
      resolve(body);
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  if (pathname === '/' || pathname === '/index.html') {
    return sendStaticFile(res, path.join(__dirname, 'index.html'), 'text/html; charset=utf-8');
  }

  if (pathname === '/admin' || pathname === '/admin.html') {
    return sendStaticFile(res, path.join(__dirname, 'admin.html'), 'text/html; charset=utf-8');
  }

  if (pathname === '/styles.css') {
    return sendStaticFile(res, path.join(__dirname, 'styles.css'), 'text/css; charset=utf-8');
  }

  if (pathname === '/script.js' || pathname === '/admin.js') {
    return sendStaticFile(res, path.join(__dirname, pathname.slice(1)), 'application/javascript; charset=utf-8');
  }

  if (pathname.startsWith('/api/cards')) {
    const method = req.method.toUpperCase();
    const cards = readCards();
    const pieces = pathname.split('/').filter(Boolean);
    const cardId = pieces.length > 2 ? pieces[2] : null;

    if (method === 'GET' || method === 'HEAD') {
      if (cardId) {
        const card = cards.find(item => item.id === cardId);
        return card ? sendJSON(res, 200, card) : sendJSON(res, 404, { error: 'Card not found' });
      }
      return sendJSON(res, 200, cards);
    }

    const bodyText = await getRequestBody(req).catch(() => '');
    let body;
    try {
      body = bodyText ? JSON.parse(bodyText) : {};
    } catch (error) {
      return sendJSON(res, 400, { error: 'Invalid JSON' });
    }

    if (method === 'POST') {
      const newCard = {
        id: `${Date.now()}`,
        word: body.word || '',
        meaning: body.meaning || '',
        partOfSpeech: body.partOfSpeech || '',
        example: body.example || '',
        rootAnalysis: body.rootAnalysis || ''
      };
      cards.push(newCard);
      writeCards(cards);
      return sendJSON(res, 201, newCard);
    }

    if (method === 'PUT' && cardId) {
      const index = cards.findIndex(item => item.id === cardId);
      if (index === -1) {
        return sendJSON(res, 404, { error: 'Card not found' });
      }
      cards[index] = {
        ...cards[index],
        word: body.word || cards[index].word,
        meaning: body.meaning || cards[index].meaning,
        partOfSpeech: body.partOfSpeech || cards[index].partOfSpeech,
        example: body.example || cards[index].example,
        rootAnalysis: body.rootAnalysis || cards[index].rootAnalysis
      };
      writeCards(cards);
      return sendJSON(res, 200, cards[index]);
    }

    if (method === 'DELETE' && cardId) {
      const index = cards.findIndex(item => item.id === cardId);
      if (index === -1) {
        return sendJSON(res, 404, { error: 'Card not found' });
      }
      const removed = cards.splice(index, 1)[0];
      writeCards(cards);
      return sendJSON(res, 200, removed);
    }

    return sendJSON(res, 405, { error: 'Method not allowed' });
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
