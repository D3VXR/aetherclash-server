import { ArraySchema, MapSchema, Schema, type } from '@colyseus/schema';

export class HordeCoopSlotState extends Schema {
  @type('number') slotIndex: number = 0;
  @type('string') playerId: string = '';
  @type('string') displayName: string = '';
  @type('boolean') ready: boolean = false;
  @type('boolean') isHost: boolean = false;
  @type('string') sessionId: string = '';
}

export class HordeCoopRoomState extends Schema {
  @type('string') roomCode: string = '';
  @type('string') hostId: string = '';
  @type('string') mapId: string = 'frontier_plains';
  @type('string') difficulty: string = 'normal';
  @type('string') playerMode: string = 'coop_2';
  @type('string') status: string = 'open';
  @type('number') createdAt: number = Date.now();
  @type([HordeCoopSlotState]) slots = new ArraySchema<HordeCoopSlotState>();
  @type('boolean') battleStarted: boolean = false;
  @type('string') battleSeed: string = '';
}

export class HordeInputFrameState extends Schema {
  @type('string') playerId: string = '';
  @type('number') tick: number = 0;
  @type('number') moveX: number = 0;
  @type('number') moveY: number = 0;
  @type('boolean') attack: boolean = false;
  @type('boolean') heavyAttack: boolean = false;
  @type('boolean') ultimate: boolean = false;
  @type('boolean') dodge: boolean = false;
  @type('boolean') block: boolean = false;
  @type('string') castPowerId: string = '';
}