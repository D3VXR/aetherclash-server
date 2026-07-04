import { Room, Client } from '@colyseus/core';
import { HordeCoopRoomState, HordeCoopSlotState } from '../schema/HordeCoopState';

const PLAYER_COUNT: Record<string, number> = {
  solo: 1,
  coop_2: 2,
  coop_3: 3,
  coop_4: 4,
};

function randomRoomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

interface JoinOptions {
  playerId?: string;
  displayName?: string;
  hostId?: string;
  hostName?: string;
  mapId?: string;
  difficulty?: string;
  playerMode?: string;
}

export class HordeCoopRoom extends Room<HordeCoopRoomState> {
  maxClients = 4;
  private playerSessionMap = new Map<string, string>();

  onCreate(options: JoinOptions) {
    const playerMode = options.playerMode ?? 'coop_2';
    const maxSlots = PLAYER_COUNT[playerMode] ?? 2;

    this.setState(new HordeCoopRoomState());
    this.state.roomCode = randomRoomCode();
    this.state.hostId = String(options.hostId ?? options.playerId ?? '');
    this.state.mapId = String(options.mapId ?? 'frontier_plains');
    this.state.difficulty = String(options.difficulty ?? 'normal');
    this.state.playerMode = playerMode;
    this.state.status = 'open';
    this.state.createdAt = Date.now();

    for (let i = 0; i < maxSlots; i++) {
      const slot = new HordeCoopSlotState();
      slot.slotIndex = i;
      slot.isHost = i === 0;
      if (i === 0) {
        slot.playerId = this.state.hostId;
        slot.displayName = String(options.hostName ?? options.displayName ?? 'Host');
        slot.ready = true;
      } else {
        slot.displayName = `Open Slot ${i + 1}`;
      }
      this.state.slots.push(slot);
    }

    this.onMessage('toggleReady', (client) => this.handleToggleReady(client));
    this.onMessage('updateLobby', (client, payload: { mapId?: string; difficulty?: string; playerMode?: string }) => {
      this.handleUpdateLobby(client, payload);
    });
    this.onMessage('fillAi', (client) => this.handleFillAi(client));
    this.onMessage('startBattle', (client) => this.handleStartBattle(client));
    this.onMessage('hordeInput', (client, payload: Record<string, unknown>) => {
      this.broadcast('hordeInput', payload, { except: client });
    });

    this.setMetadata({ roomCode: this.state.roomCode, playerMode });
  }

  onJoin(client: Client, options: JoinOptions) {
    const playerId = String(options.playerId ?? client.sessionId);
    const displayName = String(options.displayName ?? 'Commander');
    const openSlot = this.state.slots.find((slot) => !slot.playerId);

    if (openSlot) {
      openSlot.playerId = playerId;
      openSlot.displayName = displayName;
      openSlot.ready = false;
      openSlot.sessionId = client.sessionId;
      openSlot.isHost = playerId === this.state.hostId;
    } else if (this.state.slots[0] && !this.state.slots[0].playerId) {
      this.state.slots[0].playerId = playerId;
      this.state.slots[0].displayName = displayName;
      this.state.slots[0].sessionId = client.sessionId;
    }

    this.playerSessionMap.set(client.sessionId, playerId);
    this.refreshStatus();
  }

  onLeave(client: Client) {
    const playerId = this.playerSessionMap.get(client.sessionId);
    if (!playerId) return;

    const slot = this.state.slots.find((s) => s.playerId === playerId);
    if (slot && playerId !== this.state.hostId) {
      slot.playerId = '';
      slot.displayName = `Open Slot ${slot.slotIndex + 1}`;
      slot.ready = false;
      slot.sessionId = '';
      slot.isHost = false;
    }

    this.playerSessionMap.delete(client.sessionId);
    this.refreshStatus();
  }

  private getPlayerId(client: Client): string | undefined {
    return this.playerSessionMap.get(client.sessionId);
  }

  private handleToggleReady(client: Client) {
    const playerId = this.getPlayerId(client);
    if (!playerId) return;
    const slot = this.state.slots.find((s) => s.playerId === playerId);
    if (!slot) return;
    slot.ready = !slot.ready;
    this.refreshStatus();
  }

  private handleUpdateLobby(client: Client, payload: { mapId?: string; difficulty?: string; playerMode?: string }) {
    const playerId = this.getPlayerId(client);
    if (!playerId || playerId !== this.state.hostId) return;
    if (payload.mapId) this.state.mapId = payload.mapId;
    if (payload.difficulty) this.state.difficulty = payload.difficulty;
    if (payload.playerMode) this.state.playerMode = payload.playerMode;
  }

  private handleFillAi(client: Client) {
    const playerId = this.getPlayerId(client);
    if (!playerId || playerId !== this.state.hostId) return;

    this.state.slots.forEach((slot, idx) => {
      if (slot.playerId) {
        slot.ready = true;
        return;
      }
      slot.playerId = `ai-ally-${idx}`;
      slot.displayName = `AI Commander ${idx + 1}`;
      slot.ready = true;
      slot.isHost = false;
      slot.sessionId = '';
    });
    this.state.status = 'ready';
  }

  private handleStartBattle(client: Client) {
    const playerId = this.getPlayerId(client);
    if (!playerId || playerId !== this.state.hostId) return;
    if (!this.canStart()) return;

    this.state.battleStarted = true;
    this.state.battleSeed = `${Date.now()}-${this.state.roomCode}`;
    this.state.status = 'in_battle';
    this.broadcast('battleStart', {
      roomCode: this.state.roomCode,
      battleSeed: this.state.battleSeed,
      mapId: this.state.mapId,
      difficulty: this.state.difficulty,
      playerMode: this.state.playerMode,
      players: this.state.slots.map((slot) => ({
        slotIndex: slot.slotIndex,
        playerId: slot.playerId,
        displayName: slot.displayName,
        isHost: slot.isHost,
        isAi: slot.playerId.startsWith('ai-ally-'),
      })),
    });
  }

  private canStart(): boolean {
    const occupied = this.state.slots.filter((slot) => slot.playerId);
    if (!occupied.length) return false;
    return occupied.every((slot) => slot.ready || slot.playerId.startsWith('ai-ally-'));
  }

  private refreshStatus() {
    const occupied = this.state.slots.filter((slot) => slot.playerId);
    const max = PLAYER_COUNT[this.state.playerMode] ?? 2;
    if (occupied.length >= max && occupied.every((slot) => slot.ready)) {
      this.state.status = 'ready';
      return;
    }
    this.state.status = 'open';
  }
}