import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface PlayerLoadout {
  uid: string;
  name: string;
  rankTier: number;
  basePower: number;
  wallUpgradeLevel: number;
  axeLevel: number;
  cutSpeedLevel: number;
  buildSpeedLevel: number;
  weaponMult: number;
  enchantment: string;
  character: string;
  turretCount: number;
  passiveWoodPerSec: number;
  bonusWallHp: number;
}

interface PvpSideState {
  uid: string;
  name: string;
  rankTier: number;
  character: string;
  enchantment: string;
  wood: number;
  wallHp: number;
  wallMaxHp: number;
  wallTier: number;
  holdingChop: boolean;
  chopTimer: number;
  buildCooldown: number;
  launchCooldown: number;
  squadCooldown: number;
  turretTimer: number;
  loadout: PlayerLoadout;
}

interface PvpUnit {
  id: number;
  ownerSide: 'left' | 'right';
  kind: 'zombie' | 'skeleton' | 'vampire' | 'dragon';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackTimer: number;
}

interface PvpProjectile {
  ownerSide: 'left' | 'right';
  kind: 'catapult' | 'bolt' | 'breath';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
}

interface PvpRoom {
  id: string;
  code: string;
  leftSocket: WebSocket;
  rightSocket: WebSocket;
  left: PvpSideState;
  right: PvpSideState;
  units: PvpUnit[];
  projectiles: PvpProjectile[];
  nextUnitId: number;
  ended: boolean;
  tickTimer?: ReturnType<typeof setInterval>;
}

const clients = new Map<WebSocket, { player: PlayerLoadout | null; roomId: string | null }>();
const quickQueue: WebSocket[] = [];
const privateRooms = new Map<string, { code: string; hostSocket: WebSocket }>();
const activeRooms = new Map<string, PvpRoom>();

function safeSend(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function createSideState(loadout: PlayerLoadout): PvpSideState {
  const maxHp = Math.max(360, 340 + loadout.bonusWallHp + loadout.wallUpgradeLevel * 55);
  return {
    uid: loadout.uid,
    name: loadout.name,
    rankTier: loadout.rankTier,
    character: loadout.character,
    enchantment: loadout.enchantment,
    wood: 18,
    wallHp: maxHp,
    wallMaxHp: maxHp,
    wallTier: 1,
    holdingChop: false,
    chopTimer: 0,
    buildCooldown: 0,
    launchCooldown: 0,
    squadCooldown: 0,
    turretTimer: 0.6,
    loadout,
  };
}

function startPvpRoom(leftSocket: WebSocket, rightSocket: WebSocket) {
  const leftMeta = clients.get(leftSocket);
  const rightMeta = clients.get(rightSocket);
  if (!leftMeta?.player || !rightMeta?.player) return;

  const roomId = `room_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  const room: PvpRoom = {
    id: roomId,
    code: '',
    leftSocket,
    rightSocket,
    left: createSideState(leftMeta.player),
    right: createSideState(rightMeta.player),
    units: [],
    projectiles: [],
    nextUnitId: 1,
    ended: false,
  };

  leftMeta.roomId = roomId;
  rightMeta.roomId = roomId;
  activeRooms.set(roomId, room);

  safeSend(leftSocket, { type: 'match:found', roomId, yourSide: 'left', opponent: room.right });
  safeSend(rightSocket, { type: 'match:found', roomId, yourSide: 'right', opponent: room.left });

  const dt = 0.05; // 20Hz authoritative sim
  room.tickTimer = setInterval(() => {
    if (room.ended) return;

    const updateSide = (side: PvpSideState, sideKey: 'left' | 'right', opp: PvpSideState) => {
      side.buildCooldown = Math.max(0, side.buildCooldown - dt);
      side.launchCooldown = Math.max(0, side.launchCooldown - dt);
      side.squadCooldown = Math.max(0, side.squadCooldown - dt);
      side.wood = Math.min(180, side.wood + side.loadout.passiveWoodPerSec * dt);

      if (side.holdingChop) {
        side.chopTimer -= dt;
        if (side.chopTimer <= 0) {
          const swingRate = 1.85 + (side.loadout.cutSpeedLevel - 1) * 0.22;
          side.chopTimer = 1 / swingRate;
          const woodGain = 2 + Math.floor(side.loadout.axeLevel / 4);
          side.wood = Math.min(180, side.wood + woodGain);
        }
      }

      // Automated base turrets shoot nearest enemy unit or chip rival wall
      side.turretTimer -= dt;
      const turretCd = Math.max(0.32, 0.9 - side.loadout.turretCount * 0.11);
      if (side.turretTimer <= 0) {
        side.turretTimer = turretCd;
        const turretDmg = Math.round(
          (14 + side.loadout.axeLevel * 4) * side.loadout.weaponMult,
        );
        const oppUnits = room.units.filter((u) => u.ownerSide !== sideKey);
        const originX = sideKey === 'left' ? 235 : 765;
        if (oppUnits.length > 0) {
          oppUnits.sort((a, b) => Math.abs(a.x - originX) - Math.abs(b.x - originX));
          const target = oppUnits[0];
          const dir = target.x >= originX ? 1 : -1;
          room.projectiles.push({
            ownerSide: sideKey,
            kind: 'bolt',
            x: originX,
            y: 255,
            vx: dir * 420,
            vy: (target.y - 255) * 1.4,
            damage: turretDmg,
            life: 1.4,
          });
        } else {
          // Light harassing bolt at rival wall
          const dir = sideKey === 'left' ? 1 : -1;
          room.projectiles.push({
            ownerSide: sideKey,
            kind: 'bolt',
            x: originX,
            y: 255,
            vx: dir * 390,
            vy: 0,
            damage: Math.max(4, Math.round(turretDmg * 0.35)),
            life: 1.5,
          });
        }
      }

      // Check defeat
      if (opp.wallHp <= 0 && !room.ended) {
        opp.wallHp = 0;
        room.ended = true;
      }
    };

    updateSide(room.left, 'left', room.right);
    updateSide(room.right, 'right', room.left);

    // Move units across shared lane (235 <-> 765)
    for (const u of room.units) {
      const targetWallX = u.ownerSide === 'left' ? 755 : 245;
      const dir = u.ownerSide === 'left' ? 1 : -1;
      const dist = Math.abs(targetWallX - u.x);
      if (dist > 14) {
        u.x += dir * u.speed * dt;
      } else {
        u.attackTimer -= dt;
        if (u.attackTimer <= 0) {
          u.attackTimer = u.kind === 'dragon' ? 1.15 : 1.05;
          const victim = u.ownerSide === 'left' ? room.right : room.left;
          victim.wallHp = Math.max(0, victim.wallHp - u.damage);
          if (u.kind === 'dragon') {
            room.projectiles.push({
              ownerSide: u.ownerSide,
              kind: 'breath',
              x: u.x,
              y: u.y,
              vx: dir * 160,
              vy: 0,
              damage: 0,
              life: 0.35,
            });
          }
        }
      }
    }

    // Move projectiles & resolve collisions
    for (let i = room.projectiles.length - 1; i >= 0; i -= 1) {
      const p = room.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        room.projectiles.splice(i, 1);
        continue;
      }
      if (p.damage <= 0) continue;

      let consumed = false;
      for (const u of room.units) {
        if (u.ownerSide !== p.ownerSide && Math.abs(u.x - p.x) < 22) {
          u.hp -= p.damage;
          consumed = true;
          if (p.kind !== 'catapult') break;
        }
      }
      if (!consumed) {
        if (p.ownerSide === 'left' && p.x >= 755) {
          room.right.wallHp = Math.max(0, room.right.wallHp - p.damage);
          consumed = true;
        } else if (p.ownerSide === 'right' && p.x <= 245) {
          room.left.wallHp = Math.max(0, room.left.wallHp - p.damage);
          consumed = true;
        }
      }
      if (consumed) room.projectiles.splice(i, 1);
    }

    room.units = room.units.filter((u) => u.hp > 0);

    const payload = {
      type: 'room:state',
      left: {
        uid: room.left.uid,
        name: room.left.name,
        rankTier: room.left.rankTier,
        wood: Math.floor(room.left.wood),
        wallHp: Math.round(room.left.wallHp),
        wallMaxHp: room.left.wallMaxHp,
        wallTier: room.left.wallTier,
      },
      right: {
        uid: room.right.uid,
        name: room.right.name,
        rankTier: room.right.rankTier,
        wood: Math.floor(room.right.wood),
        wallHp: Math.round(room.right.wallHp),
        wallMaxHp: room.right.wallMaxHp,
        wallTier: room.right.wallTier,
      },
      units: room.units.map((u) => ({
        id: u.id,
        ownerSide: u.ownerSide,
        kind: u.kind,
        x: Math.round(u.x),
        y: Math.round(u.y),
        hp: Math.round(u.hp),
        maxHp: u.maxHp,
      })),
      projectiles: room.projectiles.map((p) => ({
        ownerSide: p.ownerSide,
        kind: p.kind,
        x: Math.round(p.x),
        y: Math.round(p.y),
      })),
    };

    safeSend(room.leftSocket, payload);
    safeSend(room.rightSocket, payload);

    if (room.ended || room.left.wallHp <= 0 || room.right.wallHp <= 0) {
      room.ended = true;
      const winnerSide = room.left.wallHp > room.right.wallHp ? 'left' : 'right';
      const winnerUid = winnerSide === 'left' ? room.left.uid : room.right.uid;
      safeSend(room.leftSocket, { type: 'room:end', winnerSide, winnerUid, reason: 'wall_destroyed' });
      safeSend(room.rightSocket, { type: 'room:end', winnerSide, winnerUid, reason: 'wall_destroyed' });
      if (room.tickTimer) clearInterval(room.tickTimer);
      activeRooms.delete(room.id);
      const lm = clients.get(room.leftSocket);
      const rm = clients.get(room.rightSocket);
      if (lm) lm.roomId = null;
      if (rm) rm.roomId = null;
    }
  }, 50);
}

function handleRoomAction(ws: WebSocket, msg: Record<string, unknown>) {
  const meta = clients.get(ws);
  if (!meta?.roomId) return;
  const room = activeRooms.get(meta.roomId);
  if (!room || room.ended) return;

  const sideKey: 'left' | 'right' = room.leftSocket === ws ? 'left' : 'right';
  const side = sideKey === 'left' ? room.left : room.right;
  const dir = sideKey === 'left' ? 1 : -1;
  const originX = sideKey === 'left' ? 245 : 755;

  if (msg.type === 'battle:chop') {
    side.holdingChop = Boolean(msg.holding);
  } else if (msg.type === 'battle:build') {
    if (side.buildCooldown <= 0 && side.wood >= 4) {
      side.wood -= 4;
      side.buildCooldown = Math.max(0.24, 1 - (side.loadout.buildSpeedLevel - 1) * 0.028);
      const heal = Math.round(30 + side.loadout.buildSpeedLevel * 7);
      side.wallHp = Math.min(side.wallMaxHp, side.wallHp + heal);
      if (side.wallTier < 4 && Math.random() < 0.35) {
        side.wallTier += 1;
      }
    }
  } else if (msg.type === 'battle:launch') {
    if (side.launchCooldown <= 0 && side.wood >= 5) {
      side.wood -= 5;
      side.launchCooldown = 0.55;
      const dmg = Math.round((46 + side.loadout.axeLevel * 16) * side.loadout.weaponMult);
      room.projectiles.push({
        ownerSide: sideKey,
        kind: 'catapult',
        x: originX,
        y: 235,
        vx: dir * 360,
        vy: 0,
        damage: dmg,
        life: 1.8,
      });
    }
  } else if (msg.type === 'battle:send_squad') {
    const kind = String(msg.squad ?? 'zombie') as PvpUnit['kind'];
    const costMap = { zombie: 6, skeleton: 9, vampire: 14, dragon: 22 };
    const cost = costMap[kind] ?? 6;
    if (side.squadCooldown <= 0 && side.wood >= cost) {
      side.wood -= cost;
      side.squadCooldown = 0.6;
      const powerScale = 1 + side.loadout.axeLevel * 0.12;
      const stats =
        kind === 'dragon'
          ? { hp: 230, speed: 58, damage: 28 }
          : kind === 'vampire'
            ? { hp: 130, speed: 82, damage: 18 }
            : kind === 'skeleton'
              ? { hp: 85, speed: 68, damage: 14 }
              : { hp: 105, speed: 60, damage: 12 };

      room.units.push({
        id: room.nextUnitId++,
        ownerSide: sideKey,
        kind,
        x: originX + dir * 10,
        y: 235 + (Math.random() - 0.5) * 65,
        hp: Math.round(stats.hp * powerScale),
        maxHp: Math.round(stats.hp * powerScale),
        speed: stats.speed,
        damage: Math.round(stats.damage * powerScale),
        attackTimer: 0.4,
      });
    }
  }
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/pvp/status', (_req, res) => {
    res.json({
      onlinePlayers: clients.size,
      queuedPlayers: quickQueue.length,
      activeBattles: activeRooms.size,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (reqUrl.pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    clients.set(ws, { player: null, roomId: null });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as Record<string, unknown>;
        const meta = clients.get(ws);
        if (!meta) return;

        if (msg.type === 'lobby:join' && msg.player && typeof msg.player === 'object') {
          meta.player = msg.player as PlayerLoadout;
          safeSend(ws, { type: 'lobby:ack', onlinePlayers: clients.size });
          return;
        }

        if (msg.type === 'match:quick') {
          if (!meta.player) return;
          const idx = quickQueue.findIndex((other) => other !== ws && other.readyState === WebSocket.OPEN);
          if (idx >= 0) {
            const opponentWs = quickQueue.splice(idx, 1)[0];
            startPvpRoom(opponentWs, ws);
          } else if (!quickQueue.includes(ws)) {
            quickQueue.push(ws);
            safeSend(ws, { type: 'match:queued', position: quickQueue.length });
          }
          return;
        }

        if (msg.type === 'match:cancel') {
          const qIdx = quickQueue.indexOf(ws);
          if (qIdx >= 0) quickQueue.splice(qIdx, 1);
          return;
        }

        if (msg.type === 'match:create_room') {
          if (!meta.player) return;
          const code = Math.random().toString(36).substring(2, 6).toUpperCase();
          privateRooms.set(code, { code, hostSocket: ws });
          safeSend(ws, { type: 'match:room_created', code });
          return;
        }

        if (msg.type === 'match:join_room') {
          if (!meta.player) return;
          const code = String(msg.code ?? '').trim().toUpperCase();
          const target = privateRooms.get(code);
          if (!target || target.hostSocket === ws || target.hostSocket.readyState !== WebSocket.OPEN) {
            safeSend(ws, { type: 'match:error', message: 'Room code not found or host offline.' });
            return;
          }
          privateRooms.delete(code);
          startPvpRoom(target.hostSocket, ws);
          return;
        }

        if (msg.type === 'battle:leave') {
          if (meta.roomId) {
            const room = activeRooms.get(meta.roomId);
            if (room && !room.ended) {
              room.ended = true;
              const winnerSide = room.leftSocket === ws ? 'right' : 'left';
              const winnerUid = winnerSide === 'left' ? room.left.uid : room.right.uid;
              const otherWs = room.leftSocket === ws ? room.rightSocket : room.leftSocket;
              safeSend(otherWs, { type: 'room:end', winnerSide, winnerUid, reason: 'opponent_forfeited' });
              if (room.tickTimer) clearInterval(room.tickTimer);
              activeRooms.delete(room.id);
              const om = clients.get(otherWs);
              if (om) om.roomId = null;
            }
            meta.roomId = null;
          }
          return;
        }

        if (String(msg.type).startsWith('battle:')) {
          handleRoomAction(ws, msg);
        }
      } catch {
        // ignore malformed packets
      }
    });

    ws.on('close', () => {
      const qIdx = quickQueue.indexOf(ws);
      if (qIdx >= 0) quickQueue.splice(qIdx, 1);
      for (const [code, room] of privateRooms.entries()) {
        if (room.hostSocket === ws) privateRooms.delete(code);
      }
      const meta = clients.get(ws);
      if (meta?.roomId) {
        const room = activeRooms.get(meta.roomId);
        if (room && !room.ended) {
          room.ended = true;
          const winnerSide = room.leftSocket === ws ? 'right' : 'left';
          const winnerUid = winnerSide === 'left' ? room.left.uid : room.right.uid;
          const otherWs = room.leftSocket === ws ? room.rightSocket : room.leftSocket;
          safeSend(otherWs, { type: 'room:end', winnerSide, winnerUid, reason: 'opponent_disconnected' });
          if (room.tickTimer) clearInterval(room.tickTimer);
          activeRooms.delete(room.id);
          const om = clients.get(otherWs);
          if (om) om.roomId = null;
        }
      }
      clients.delete(ws);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
export class ErrorOverlay extends HTMLElement {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function updateStyle(id, css) {
  let style = document.querySelector('style[data-vite-dev-id="' + id + '"]');
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
  }
  style.textContent = css;
}
export function removeStyle(id) {
  const style = document.querySelector('style[data-vite-dev-id="' + id + '"]');
  if (style) style.remove();
}
export function injectQuery(url) {
  return url;
}
`);
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Timber Bastion server running on http://0.0.0.0:${PORT}`);
  });
}

void bootstrap();
