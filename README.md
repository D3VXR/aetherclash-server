# Aetherclash Game Server

Realtime Colyseus server for Horde Mode co-op lobbies and battle input relay.

## Endpoints

- `GET /health` — service health
- `GET /horde/rooms/:code` — resolve a lobby code to a Colyseus `roomId`
- WebSocket — Colyseus `horde_coop` room

## Local dev

```bash
npm install
npm run dev
```

Set in the Next.js client `.env.local`:

```
NEXT_PUBLIC_AETHERCLASH_GAME_SERVER=http://localhost:2567
```

## Deploy (Render)

Connect this repo to Render using `render.yaml`, or deploy manually with `npm run build && npm start`."# aetherclash-server" 
