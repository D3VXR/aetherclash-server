import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { matchMaker } from '@colyseus/core';
import { HordeCoopRoom } from './rooms/HordeCoopRoom';

const PORT = Number(process.env.PORT ?? 2567);
const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'aetherclash-server', ts: Date.now() });
});

app.get('/horde/rooms/:code', async (req, res) => {
  try {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Missing room code' });
      return;
    }

    const rooms = await matchMaker.query({ name: 'horde_coop' });
    const match = rooms.find((room) => String(room.metadata?.roomCode ?? '').toUpperCase() === code);
    if (!match) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    res.json({
      roomId: match.roomId,
      roomCode: match.metadata?.roomCode ?? code,
      clients: match.clients,
      maxClients: match.maxClients,
    });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Lookup failed' });
  }
});

const httpServer = createServer(app);
const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer }),
});

gameServer.define('horde_coop', HordeCoopRoom).enableRealtimeListing();

gameServer.listen(PORT).then(() => {
  console.log(`[aetherclash-server] listening on :${PORT}`);
});