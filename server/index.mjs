import { createServer } from 'node:http';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { WebSocketServer } from 'ws';

const scryptAsync = promisify(scrypt);
const PORT = Number(process.env.PORT || 8787);
const DATA = process.env.DATA_FILE || 'data/lome.json';
const ORIGIN = process.env.CORS_ORIGIN || '*';
const QUARTIERS = new Set(['be', 'tokoin', 'agoe']);

function load() {
  if (!existsSync(DATA)) return { users: [], tokens: {} };
  return JSON.parse(readFileSync(DATA, 'utf8'));
}

let db = load();
function saveDb() {
  mkdirSync('data', { recursive: true });
  writeFileSync(DATA, JSON.stringify(db));
}

async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const buf = await scryptAsync(password, salt, 32);
  return { salt, hash: Buffer.from(buf).toString('hex') };
}

function checkPassword(password, salt, hash) {
  return scryptAsync(password, salt, 32).then((buf) => {
    const left = Buffer.from(buf);
    const right = Buffer.from(hash, 'hex');
    return left.length === right.length && timingSafeEqual(left, right);
  });
}

function publicUser(user) {
  return {
    id: user.id,
    pseudo: user.pseudo,
    phone: user.phone || '',
    quartier: user.quartier,
    shirt: user.shirt ?? 0,
    money: user.money ?? 5000,
    x: user.x,
    z: user.z,
    yaw: user.yaw ?? 2,
    home: user.home || 'chambre',
    furniture: user.furniture || [],
    jobRank: user.jobRank || 1,
    couple: user.couple || null,
  };
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function send(res, code, body) {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': ORIGIN === '*' ? '*' : ORIGIN,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(body));
}

const live = new Map();
const votes = { be: 0, tokoin: 0, agoe: 0 };

function broadcast(payload, except) {
  const raw = JSON.stringify(payload);
  for (const entry of live.values()) {
    if (entry.id === except) continue;
    if (entry.socket.readyState === 1) entry.socket.send(raw);
  }
}

function snapshot() {
  return [...live.values()].map((entry) => ({
    id: entry.id,
    pseudo: entry.pseudo,
    x: entry.x,
    z: entry.z,
    yaw: entry.yaw,
    mount: entry.mount,
    shirt: entry.shirt,
    quartier: entry.quartier,
  }));
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url || '/', 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/api/live') {
    return send(res, 200, { online: live.size, votes });
  }
  if (req.method === 'POST' && url.pathname === '/api/register') {
    const body = await readBody(req);
    const pseudo = String(body.pseudo || '').trim();
    const password = String(body.password || '');
    const phone = String(body.phone || '').trim().slice(0, 20);
    if (!/^[\p{L}\p{N}_]{3,16}$/u.test(pseudo)) return send(res, 400, { error: 'Pseudo : 3 à 16 lettres ou chiffres.' });
    if (password.length < 6) return send(res, 400, { error: 'Mot de passe trop court (6 caractères).' });
    if (body.adult !== true) return send(res, 400, { error: 'Il faut avoir 18 ans.' });
    if (!QUARTIERS.has(body.quartier)) return send(res, 400, { error: 'Choisis un quartier.' });
    if (db.users.some((user) => user.pseudo.toLowerCase() === pseudo.toLowerCase())) {
      return send(res, 409, { error: 'Ce pseudo est déjà pris.' });
    }
    const { salt, hash } = await hashPassword(password);
    const user = {
      id: randomBytes(8).toString('hex'),
      pseudo,
      salt,
      hash,
      phone,
      quartier: body.quartier,
      shirt: Number(body.shirt) || 0,
      money: 5000,
      x: null,
      z: null,
      yaw: 2,
      home: 'chambre',
      furniture: [],
      jobRank: 1,
      couple: null,
    };
    db.users.push(user);
    const token = randomBytes(24).toString('hex');
    db.tokens[token] = user.id;
    saveDb();
    return send(res, 201, { token, user: publicUser(user) });
  }
  if (req.method === 'POST' && url.pathname === '/api/login') {
    const body = await readBody(req);
    const user = db.users.find((item) => item.pseudo.toLowerCase() === String(body.pseudo || '').trim().toLowerCase());
    if (!user || !(await checkPassword(String(body.password || ''), user.salt, user.hash))) {
      return send(res, 401, { error: 'Pseudo ou mot de passe incorrect.' });
    }
    const token = randomBytes(24).toString('hex');
    db.tokens[token] = user.id;
    saveDb();
    return send(res, 200, { token, user: publicUser(user) });
  }
  if (req.method === 'POST' && url.pathname === '/api/profile') {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const user = db.users.find((item) => item.id === db.tokens[token]);
    if (!user) return send(res, 401, { error: 'Session expirée.' });
    const body = await readBody(req);
    if (typeof body.money === 'number') user.money = body.money;
    if (typeof body.x === 'number') user.x = body.x;
    if (typeof body.z === 'number') user.z = body.z;
    if (typeof body.yaw === 'number') user.yaw = body.yaw;
    if (Array.isArray(body.furniture)) user.furniture = body.furniture.slice(0, 24);
    if (typeof body.jobRank === 'number') user.jobRank = body.jobRank;
    if (body.home) user.home = body.home;
    saveDb();
    return send(res, 200, { user: publicUser(user) });
  }
  return send(res, 404, { error: 'Introuvable' });
});

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (socket, req) => {
  const token = new URL(req.url || '', 'http://localhost').searchParams.get('token') || '';
  const user = db.users.find((item) => item.id === db.tokens[token]);
  if (!user) {
    socket.close(4001, 'auth');
    return;
  }
  const entry = {
    id: user.id,
    pseudo: user.pseudo,
    shirt: user.shirt ?? 0,
    quartier: user.quartier,
    x: user.x ?? 0,
    z: user.z ?? 0,
    yaw: user.yaw ?? 2,
    mount: 'foot',
    socket,
  };
  live.set(user.id, entry);
  socket.send(JSON.stringify({ t: 'welcome', you: publicUser(user), players: snapshot(), online: live.size, votes }));
  broadcast({ t: 'join', player: snapshot().find((item) => item.id === user.id) }, user.id);
  broadcast({ t: 'online', online: live.size });

  socket.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (msg.t === 'move') {
      entry.x = Number(msg.x) || 0;
      entry.z = Number(msg.z) || 0;
      entry.yaw = Number(msg.yaw) || 0;
      entry.mount = String(msg.mount || 'foot');
    } else if (msg.t === 'chat') {
      const text = String(msg.text || '').trim().slice(0, 180);
      const channel = ['ici', 'quartier', 'ville'].includes(msg.channel) ? msg.channel : 'ici';
      if (!text) return;
      const packet = { t: 'chat', from: user.pseudo, id: user.id, text, channel, x: entry.x, z: entry.z, quartier: entry.quartier };
      for (const other of live.values()) {
        if (channel === 'ici' && Math.hypot(other.x - entry.x, other.z - entry.z) > 80 && other.id !== entry.id) continue;
        if (channel === 'quartier' && other.quartier !== entry.quartier) continue;
        if (other.socket.readyState === 1) other.socket.send(JSON.stringify(packet));
      }
    } else if (msg.t === 'vote') {
      if (QUARTIERS.has(entry.quartier) && !entry.voted) {
        entry.voted = true;
        votes[entry.quartier] += 1;
        broadcast({ t: 'votes', votes });
        socket.send(JSON.stringify({ t: 'votes', votes }));
      }
    } else if (msg.t === 'couple') {
      const target = live.get(String(msg.to || ''));
      if (target && target.socket.readyState === 1) {
        target.socket.send(JSON.stringify({ t: 'couple', from: user.pseudo, id: user.id }));
      }
    } else if (msg.t === 'couple-yes') {
      const other = db.users.find((item) => item.id === msg.id);
      if (other) {
        user.couple = other.pseudo;
        other.couple = user.pseudo;
        saveDb();
        const yes = { t: 'couple-ok', a: user.pseudo, b: other.pseudo };
        socket.send(JSON.stringify(yes));
        const remote = live.get(other.id);
        if (remote?.socket.readyState === 1) remote.socket.send(JSON.stringify(yes));
      }
    }
  });

  socket.on('close', () => {
    live.delete(user.id);
    broadcast({ t: 'leave', id: user.id });
    broadcast({ t: 'online', online: live.size });
  });
});

setInterval(() => {
  const packet = JSON.stringify({ t: 'snap', players: snapshot(), online: live.size });
  for (const entry of live.values()) {
    if (entry.socket.readyState === 1) entry.socket.send(packet);
  }
}, 120);

server.listen(PORT, () => {
  console.log(`Lomé en ligne · http://localhost:${PORT} · joueurs ${live.size}`);
});
