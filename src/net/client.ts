export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

export interface Account {
  id: string;
  pseudo: string;
  phone: string;
  quartier: 'be' | 'tokoin' | 'agoe';
  shirt: number;
  money: number;
  x: number | null;
  z: number | null;
  yaw: number;
  home: string;
  furniture: { kind: string; x: number; z: number }[];
  jobRank: number;
  couple: string | null;
}

export interface NetPlayer {
  id: string;
  pseudo: string;
  x: number;
  z: number;
  yaw: number;
  mount: string;
  shirt: number;
  quartier: string;
}

async function post(path: string, body: unknown, token?: string) {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = (await response.json()) as { error?: string; token?: string; user?: Account };
  if (!response.ok) throw new Error(data.error || 'Erreur réseau');
  return data;
}

export function register(body: {
  pseudo: string;
  password: string;
  phone: string;
  adult: boolean;
  quartier: string;
  shirt: number;
}) {
  return post('/api/register', body);
}

export function login(pseudo: string, password: string) {
  return post('/api/login', { pseudo, password });
}

export function saveProfile(token: string, body: unknown) {
  return post('/api/profile', body, token);
}

export async function liveCount(): Promise<number> {
  try {
    const response = await fetch(`${API_URL}/api/live`);
    const data = (await response.json()) as { online: number };
    return data.online || 0;
  } catch {
    return 0;
  }
}

export interface NetHandlers {
  welcome: (you: Account, players: NetPlayer[]) => void;
  snap: (players: NetPlayer[], online: number) => void;
  leave: (id: string) => void;
  chat: (msg: { from: string; text: string; channel: string; id: string }) => void;
  couple: (from: string, id: string) => void;
  coupleOk: (names: string) => void;
  votes: (votes: Record<string, number>) => void;
  online: (n: number) => void;
}

export function connectCity(token: string, handlers: NetHandlers) {
  const ws = new WebSocket(`${API_URL.replace(/^http/, 'ws')}/ws?token=${token}`);
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(String(event.data)) as { t: string; [key: string]: unknown };
    if (msg.t === 'welcome') handlers.welcome(msg.you as Account, (msg.players as NetPlayer[]) || []);
    if (msg.t === 'snap') handlers.snap((msg.players as NetPlayer[]) || [], Number(msg.online) || 0);
    if (msg.t === 'leave') handlers.leave(String(msg.id));
    if (msg.t === 'chat') handlers.chat(msg as unknown as { from: string; text: string; channel: string; id: string });
    if (msg.t === 'couple') handlers.couple(String(msg.from), String(msg.id));
    if (msg.t === 'couple-ok') handlers.coupleOk(`${msg.a} & ${msg.b}`);
    if (msg.t === 'votes') handlers.votes(msg.votes as Record<string, number>);
    if (msg.t === 'online') handlers.online(Number(msg.online) || 0);
  });
  return {
    send(data: unknown) {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
    },
    close() {
      ws.close();
    },
  };
}
