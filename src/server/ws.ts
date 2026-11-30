import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { eq, or } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateDbUser } from '../middleware/auth.ts';
import { db } from '../db/index.ts';
import { matches } from '../db/schema.ts';

interface ClientSocket extends WebSocket {
  userId?: number;
  isAlive?: boolean;
}

const clientsByUserId = new Map<number, Set<ClientSocket>>();

export function getOnlineUserIds(): number[] {
  return Array.from(clientsByUserId.keys());
}

export function broadcastToUsers(userIds: number[], payload: Record<string, unknown>) {
  const encoded = JSON.stringify(payload);
  for (const uid of userIds) {
    const sockets = clientsByUserId.get(uid);
    if (!sockets) continue;
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(encoded);
      }
    }
  }
}

export function attachWebSocketServer(httpServer: HttpServer) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws: ClientSocket) => {
    ws.isAlive = true;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (raw) => {
      try {
        const data = JSON.parse(raw.toString()) as {
          type?: string;
          token?: string;
          matchId?: number;
        };

        if (data.type === 'auth' && data.token) {
          const decoded = await adminAuth.verifyIdToken(data.token);
          const dbUser = await getOrCreateDbUser(
            decoded.uid,
            decoded.email || `${decoded.uid}@anbu.app`,
            decoded.name
          );
          ws.userId = dbUser.id;

          if (!clientsByUserId.has(dbUser.id)) {
            clientsByUserId.set(dbUser.id, new Set());
          }
          clientsByUserId.get(dbUser.id)!.add(ws);

          ws.send(JSON.stringify({ type: 'auth:ok', userId: dbUser.id }));
        } else if (data.type === 'typing' && ws.userId && data.matchId) {
          const matchRows = await db
            .select()
            .from(matches)
            .where(eq(matches.id, Number(data.matchId)));
          const m = matchRows[0];
          if (m && (m.userAId === ws.userId || m.userBId === ws.userId)) {
            const targetId = m.userAId === ws.userId ? m.userBId : m.userAId;
            broadcastToUsers([targetId], {
              type: 'chat:typing',
              matchId: m.id,
              senderId: ws.userId,
            });
          }
        }
      } catch (err) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid WebSocket event or token' }));
      }
    });

    ws.on('close', () => {
      if (ws.userId) {
        const set = clientsByUserId.get(ws.userId);
        if (set) {
          set.delete(ws);
          if (set.size === 0) {
            clientsByUserId.delete(ws.userId);
          }
        }
      }
    });
  });

  const interval = setInterval(() => {
    wss.clients.forEach((socket) => {
      const client = socket as ClientSocket;
      if (client.isAlive === false) {
        client.terminate();
        return;
      }
      client.isAlive = false;
      client.ping();
    });
  }, 30000);

  wss.on('close', () => clearInterval(interval));
  return wss;
}

export async function getMatchParticipantIds(matchId: number): Promise<number[]> {
  const rows = await db.select().from(matches).where(eq(matches.id, matchId));
  if (!rows[0]) return [];
  return [rows[0].userAId, rows[0].userBId];
}

export async function isUserInMatch(matchId: number, userId: number): Promise<boolean> {
  const rows = await db
    .select()
    .from(matches)
    .where(or(eq(matches.userAId, userId), eq(matches.userBId, userId)));
  return rows.some((r) => r.id === matchId && r.status === 'active');
}
