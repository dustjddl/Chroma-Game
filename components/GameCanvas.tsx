
import React, { useEffect, useRef } from 'react';
import { 
  Player, 
  PlayerColor, 
  Bullet, 
  BulletType, 
  Zone,
} from '../types';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  PLAYER_RADIUS, 
  PLAYER_SPEED, 
  COLORS,
  STUN_DURATION,
  BULLET_SPEED_NORMAL,
  BULLET_LIFETIME,
  BULLET_RADIUS,
  HOMING_STOP_DISTANCE,
  HOMING_TURN_SPEED,
  BULLET_SPEED_HOMING,
  ZONE_WARNING_DURATION,
  ZONE_ACTIVE_DURATION,
  SPAWN_INTERVAL_INITIAL,
  SPAWN_INTERVAL_MIN,
  DIFFICULTY_RAMP_INTERVAL,
  INVINCIBLE_DURATION
} from '../constants';

interface GameCanvasProps {
  onGameOver: (score: number, time: number) => void;
  onVictory: (score: number, time: number) => void;
  onUpdateHUD: (time: number, score: number) => void;
}

// Input state tracking outside React render cycle
const keys = {
  w: false,
  a: false,
  s: false,
  d: false,
  arrowup: false,
  arrowleft: false,
  arrowdown: false,
  arrowright: false,
};

export const GameCanvas: React.FC<GameCanvasProps> = ({ 
  onGameOver, 
  onVictory, 
  onUpdateHUD
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastTimeRef = useRef<number>(0);
  
  // Game State Refs (Mutable for performance)
  const gameStateRef = useRef({
    isRunning: true,
    totalTime: 0, // Total running time in seconds
    gameTime: 0,  // Game logic time (for 5 min limit)
    score: 0,
    
    // Timers for spawning/events
    spawnInterval: SPAWN_INTERVAL_INITIAL,
    spawnTimer: 0,
    zoneSpawnTimer: 0,
    difficultyTimer: 0,
    hudTimer: 0,

    players: [
        {
            pos: { x: CANVAS_WIDTH / 3, y: CANVAS_HEIGHT / 2 },
            radius: PLAYER_RADIUS,
            color: PlayerColor.RED,
            speed: PLAYER_SPEED,
            isStunned: false,
            stunTimer: 0,
            invincibleTimer: 0,
            facingAngle: 0
        },
        {
            pos: { x: (CANVAS_WIDTH / 3) * 2, y: CANVAS_HEIGHT / 2 },
            radius: PLAYER_RADIUS,
            color: PlayerColor.BLUE,
            speed: PLAYER_SPEED,
            isStunned: false,
            stunTimer: 0,
            invincibleTimer: 0,
            facingAngle: Math.PI 
        }
    ] as Player[],
    bullets: [] as Bullet[],
    zones: [] as Zone[],
    zoneIdCounter: 0,
    bulletIdCounter: 0
  });

  useEffect(() => {
    // Input Listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in keys) (keys as any)[k] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in keys) (keys as any)[k] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let animationFrameId: number;

    const gameLoop = (timestamp: number) => {
      if (!gameStateRef.current.isRunning) return;

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = timestamp;
      }

      // Calculate Delta Time (in seconds)
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = timestamp;

      const state = gameStateRef.current;
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;

      // --- UPDATE LOGIC (Time Based) ---
      state.totalTime += dt;
      state.gameTime += dt;
      
      // Timers
      state.difficultyTimer += dt;
      state.hudTimer += dt;
      state.spawnTimer += dt;
      state.zoneSpawnTimer += dt;

      // Difficulty Ramp
      if (state.difficultyTimer >= DIFFICULTY_RAMP_INTERVAL) {
          state.difficultyTimer = 0;
          state.spawnInterval = Math.max(SPAWN_INTERVAL_MIN, state.spawnInterval - 0.1);
      }

      // HUD Update
      if (state.hudTimer >= 1.0) {
          state.hudTimer = 0;
          onUpdateHUD(Math.floor(state.gameTime), state.score);
      }

      // Victory Check
      if (state.gameTime >= 300) {
          state.isRunning = false;
          onVictory(state.score, state.gameTime);
          return;
      }

      // Player Movement & Status
      state.players.forEach((player, index) => {
          if (player.stunTimer > 0) {
            player.stunTimer -= dt;
            if (player.stunTimer <= 0) {
              player.isStunned = false;
              player.stunTimer = 0;
              player.invincibleTimer = INVINCIBLE_DURATION;
            }
          }
          if (player.invincibleTimer > 0) {
            player.invincibleTimer -= dt;
          }

          if (!player.isStunned) {
            let dx = 0;
            let dy = 0;
            
            if (index === 0) { // RED - WASD
                if (keys.w) dy -= 1;
                if (keys.s) dy += 1;
                if (keys.a) dx -= 1;
                if (keys.d) dx += 1;
            } else { // BLUE - ARROWS
                if (keys.arrowup) dy -= 1;
                if (keys.arrowdown) dy += 1;
                if (keys.arrowleft) dx -= 1;
                if (keys.arrowright) dx += 1;
            }

            if (dx !== 0 || dy !== 0) {
              // Update facing angle based on movement
              player.facingAngle = Math.atan2(dy, dx);

              const length = Math.sqrt(dx * dx + dy * dy);
              dx /= length;
              dy /= length;
              player.pos.x += dx * player.speed * dt;
              player.pos.y += dy * player.speed * dt;

              player.pos.x = Math.max(player.radius, Math.min(CANVAS_WIDTH - player.radius, player.pos.x));
              player.pos.y = Math.max(player.radius, Math.min(CANVAS_HEIGHT - player.radius, player.pos.y));
            }
          }
      });

      // PvP Collision Check
      const p1 = state.players[0];
      const p2 = state.players[1];
      if (p1 && p2) {
        const dx = p1.pos.x - p2.pos.x;
        const dy = p1.pos.y - p2.pos.y;
        const distSq = dx*dx + dy*dy;
        const radiusSum = p1.radius + p2.radius;

        if (distSq < radiusSum * radiusSum) {
          if (p1.invincibleTimer <= 0 && p2.invincibleTimer <= 0) {
            if (!p1.isStunned || !p2.isStunned) {
               p1.isStunned = true;
               p1.stunTimer = STUN_DURATION;
               p2.isStunned = true;
               p2.stunTimer = STUN_DURATION;
            }
          }
        }
      }

      // Spawning
      if (state.spawnTimer >= state.spawnInterval) {
        state.spawnTimer = 0;
        spawnBullet(state);
      }
      if (state.zoneSpawnTimer >= state.spawnInterval * 5) {
        state.zoneSpawnTimer = 0;
        spawnZone(state);
      }

      // Bullet (Zombie) Logic
      for (let i = state.bullets.length - 1; i >= 0; i--) {
        const b = state.bullets[i];
        b.lifetime -= dt;

        // Homing Logic
        if (b.type === BulletType.HOMING && b.isHoming) {
          const targetPlayer = b.color === PlayerColor.RED ? state.players[1] : state.players[0];
          const dx = targetPlayer.pos.x - b.pos.x;
          const dy = targetPlayer.pos.y - b.pos.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          
          if (dist < 200) { // Reduced stop distance from 300 to 200 for more aggressive tracking
            b.isHoming = false; 
          } else {
            const targetAngle = Math.atan2(dy, dx);
            let diff = targetAngle - (b.angle || 0);
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            
            const turnAmount = HOMING_TURN_SPEED * dt;
            b.angle = (b.angle || 0) + Math.sign(diff) * Math.min(Math.abs(diff), turnAmount);
            b.velocity.x = Math.cos(b.angle) * 260; // Increased homing speed slightly (was 240)
            b.velocity.y = Math.sin(b.angle) * 260;
          }
        }

        b.pos.x += b.velocity.x * dt;
        b.pos.y += b.velocity.y * dt;

        if (b.lifetime <= 0 || 
            b.pos.x < -50 || b.pos.x > CANVAS_WIDTH + 50 || 
            b.pos.y < -50 || b.pos.y > CANVAS_HEIGHT + 50) {
          state.bullets.splice(i, 1);
          continue;
        }

        // Collision Check
        let bulletRemoved = false;
        for (const player of state.players) {
            const distSq = (b.pos.x - player.pos.x)**2 + (b.pos.y - player.pos.y)**2;
            const radiusSum = b.radius + player.radius;

            if (distSq < radiusSum * radiusSum) {
                if (b.color === player.color) {
                    state.score += 10;
                    bulletRemoved = true;
                    break; 
                } else {
                    if (player.invincibleTimer <= 0) {
                        if (player.isStunned) {
                            state.isRunning = false;
                            onGameOver(state.score, Math.floor(state.gameTime));
                            return;
                        } else {
                            player.isStunned = true;
                            player.stunTimer = STUN_DURATION;
                            player.invincibleTimer = INVINCIBLE_DURATION; // Grant invincibility on stun
                            bulletRemoved = true; 
                            break;
                        }
                    }
                }
            }
        }
        if (bulletRemoved) state.bullets.splice(i, 1);
      }

      // Zone Logic
      for (let i = state.zones.length - 1; i >= 0; i--) {
        const z = state.zones[i];
        z.timer += dt;

        if (z.state === 'WARNING' && z.timer >= ZONE_WARNING_DURATION) {
          z.state = 'ACTIVE';
          z.timer = 0; 
        } else if (z.state === 'ACTIVE') {
          for (const player of state.players) {
             if (player.invincibleTimer <= 0) {
                const pX = player.pos.x;
                const pY = player.pos.y;
                const closestX = Math.max(z.x, Math.min(pX, z.x + z.width));
                const closestY = Math.max(z.y, Math.min(pY, z.y + z.height));
                const dX = pX - closestX;
                const dY = pY - closestY;
                const distSq = dX*dX + dY*dY;

                if (distSq < (player.radius * player.radius)) {
                    if (z.color !== player.color) {
                         if (player.isStunned) {
                            state.isRunning = false;
                            onGameOver(state.score, Math.floor(state.gameTime));
                            return;
                         } else {
                            player.isStunned = true;
                            player.stunTimer = STUN_DURATION;
                            // FIX: Grant invincibility immediately to prevent instant death in next frame
                            player.invincibleTimer = INVINCIBLE_DURATION; 
                         }
                    }
                }
             }
          }
          if (z.timer >= ZONE_ACTIVE_DURATION) state.zones.splice(i, 1);
        }
      }

      // --- RENDER LOGIC ---
      
      // Draw Background
      ctx.fillStyle = '#1e293b'; // slate-800
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw Grid (Floor tiles)
      ctx.strokeStyle = '#334155'; // slate-700
      ctx.lineWidth = 2;
      for(let i=0; i<CANVAS_WIDTH; i+=100) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i, CANVAS_HEIGHT); ctx.stroke(); }
      for(let i=0; i<CANVAS_HEIGHT; i+=100) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(CANVAS_WIDTH, i); ctx.stroke(); }

      // Draw Zones
      state.zones.forEach(z => drawBioZone(ctx, z));

      // Draw Bullets (Zombies)
      state.bullets.forEach(b => drawZombie(ctx, b));

      // Draw Players (Survivors)
      state.players.forEach((p, index) => {
        // Flash effect
        if (p.invincibleTimer > 0 && Math.floor(state.totalTime * 8) % 2 === 0) return;
        drawSurvivor(ctx, p, index);
      });
      
      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      gameStateRef.current.isRunning = false;
    };
  }, [onGameOver, onVictory, onUpdateHUD]);

  // --- RENDERING HELPERS ---

  const drawZombie = (ctx: CanvasRenderingContext2D, b: Bullet) => {
    ctx.save();
    ctx.translate(b.pos.x, b.pos.y);
    // Rotate to face velocity
    const angle = Math.atan2(b.velocity.y, b.velocity.x);
    ctx.rotate(angle);

    const mainColor = b.color === PlayerColor.RED ? COLORS[PlayerColor.RED] : COLORS[PlayerColor.BLUE];
    
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 5, b.radius, b.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Arms (Asymmetric and reaching)
    ctx.fillStyle = COLORS.ZOMBIE_SKIN || '#65a30d';
    // Left Arm (Reached out further)
    ctx.beginPath();
    ctx.ellipse(b.radius, -b.radius * 0.4, b.radius * 0.9, b.radius * 0.25, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Hand L
    ctx.beginPath();
    ctx.arc(b.radius * 1.8, -b.radius * 0.3, b.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Right Arm (Closer)
    ctx.beginPath();
    ctx.ellipse(b.radius * 0.8, b.radius * 0.4, b.radius * 0.8, b.radius * 0.25, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Hand R
    ctx.beginPath();
    ctx.arc(b.radius * 1.5, b.radius * 0.3, b.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Body/Head (Irregular shape)
    ctx.fillStyle = COLORS.ZOMBIE_SKIN || '#65a30d';
    ctx.beginPath();
    // Lumpy head shape
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    // Shoulders
    ctx.ellipse(-b.radius * 0.2, 0, b.radius * 0.8, b.radius * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vest/Clothes (Tattered)
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(-b.radius * 0.2, 0, b.radius * 0.7, 0, Math.PI * 2);
    ctx.fill();

    // Blood Splatter (Random-looking but deterministic based on size)
    ctx.fillStyle = '#7f1d1d'; // Dark red
    ctx.beginPath();
    ctx.arc(b.radius * 0.4, -b.radius * 0.3, b.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (Glowing)
    ctx.fillStyle = b.type === BulletType.HOMING ? '#ffff00' : '#e2e8f0'; 
    ctx.shadowColor = b.type === BulletType.HOMING ? '#ffff00' : 'transparent';
    ctx.shadowBlur = b.type === BulletType.HOMING ? 10 : 0;
    
    ctx.beginPath();
    // Uneven eyes for zombie look
    ctx.arc(b.radius * 0.3, -b.radius * 0.25, b.radius * 0.15, 0, Math.PI * 2); // Right eye
    ctx.arc(b.radius * 0.3, b.radius * 0.35, b.radius * 0.18, 0, Math.PI * 2); // Left eye (slightly lower)
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  };

  const drawSurvivor = (ctx: CanvasRenderingContext2D, p: Player, index: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    
    // Rotate entire context to face moving direction
    ctx.rotate(p.facingAngle);

    const mainColor = p.color === PlayerColor.RED ? COLORS[PlayerColor.RED] : COLORS[PlayerColor.BLUE];

    // Status Ring (Stunned)
    if (p.isStunned) {
        ctx.strokeStyle = COLORS.STUNNED;
        ctx.lineWidth = 3;
        ctx.beginPath();
        // Counter-rotate text so it stays upright
        ctx.arc(0, 0, p.radius * 1.8, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 5, p.radius * 1.2, p.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body (Shoulders/Vest)
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    // Shoulders
    ctx.ellipse(-p.radius * 0.2, 0, p.radius * 0.8, p.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fillRect(-p.radius * 0.2, -p.radius * 0.8, p.radius * 0.5, p.radius * 1.6);
    ctx.fill();

    // Arms
    ctx.fillStyle = COLORS.SURVIVOR_SKIN || '#fca5a5';
    // Left Arm
    ctx.beginPath();
    ctx.ellipse(0, -p.radius * 0.7, p.radius * 0.5, p.radius * 0.25, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Right Arm (Holding Gun)
    ctx.beginPath();
    ctx.ellipse(p.radius * 0.2, p.radius * 0.7, p.radius * 0.6, p.radius * 0.25, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Gun
    ctx.fillStyle = '#334155'; // Dark Gunmetal
    ctx.fillRect(0, p.radius * 0.4, p.radius * 1.4, p.radius * 0.4); // Barrel
    ctx.fillStyle = '#0f172a'; // Handle
    ctx.fillRect(0, p.radius * 0.4, p.radius * 0.4, p.radius * 0.5);

    // Muzzle Flash (Optional: could add when shooting, but passive for now)

    // Head
    ctx.fillStyle = COLORS.SURVIVOR_SKIN || '#fca5a5';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Helmet/Hat
    ctx.fillStyle = index === 0 ? '#7f1d1d' : '#1e3a8a'; // Darker team color
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
    // Visor/Goggles
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(p.radius * 0.2, -p.radius * 0.25, p.radius * 0.4, p.radius * 0.5, 2);
    ctx.fill();

    // Player Label (Rotate back to be upright)
    ctx.save();
    ctx.rotate(-p.facingAngle); 
    ctx.font = 'bold 14px Arial';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 3;
    ctx.strokeText(index === 0 ? "P1" : "P2", 0, -p.radius * 1.5);
    ctx.fillText(index === 0 ? "P1" : "P2", 0, -p.radius * 1.5);
    
    if (p.isStunned) {
        ctx.fillStyle = COLORS.STUNNED;
        ctx.font = 'bold 12px Arial';
        ctx.fillText('STUN!', 0, -p.radius * 2.5);
    }
    ctx.restore();

    ctx.restore();
  };

  const drawBioZone = (ctx: CanvasRenderingContext2D, z: Zone) => {
    const isRed = z.color === PlayerColor.RED;
    const baseColor = isRed ? COLORS[PlayerColor.RED] : COLORS[PlayerColor.BLUE];
    
    ctx.save();
    
    if (z.state === 'WARNING') {
        // Warning stripes
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(z.x, z.y, z.width, z.height);
        
        ctx.fillStyle = isRed ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)';
        ctx.fillRect(z.x, z.y, z.width, z.height);
        
        // Diagonal hatch
        ctx.beginPath();
        ctx.strokeStyle = isRed ? 'rgba(239, 68, 68, 0.3)' : 'rgba(59, 130, 246, 0.3)';
        ctx.lineWidth = 4;
        for (let i = -z.height; i < z.width; i += 20) {
            ctx.moveTo(z.x + i, z.y);
            ctx.lineTo(z.x + i + 20, z.y + 20); // small hatch
             // Actually full diagonal
            ctx.moveTo(z.x + i, z.y + z.height);
            ctx.lineTo(z.x + i + z.height, z.y);
        }
        ctx.stroke();
        
    } else {
        // Active Toxic Pool
        ctx.fillStyle = baseColor;
        ctx.globalAlpha = 0.7;
        ctx.fillRect(z.x, z.y, z.width, z.height);
        
        // Bubbles effect
        ctx.fillStyle = 'white';
        ctx.globalAlpha = 0.3;
        const time = Date.now() / 200;
        for(let i=0; i<5; i++) {
             const bx = z.x + (Math.sin(time + i) * 0.5 + 0.5) * z.width;
             const by = z.y + (Math.cos(time + i*2) * 0.5 + 0.5) * z.height;
             ctx.beginPath();
             ctx.arc(bx, by, 5 + Math.sin(time)*2, 0, Math.PI*2);
             ctx.fill();
        }
        
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.strokeRect(z.x, z.y, z.width, z.height);
    }
    
    ctx.restore();
  };

  // Helper Functions
  const spawnBullet = (state: any) => {
    const edge = Math.floor(Math.random() * 4);
    let startX = 0, startY = 0;
    
    switch(edge) {
      case 0: startX = Math.random() * CANVAS_WIDTH; startY = -40; break;
      case 1: startX = CANVAS_WIDTH + 40; startY = Math.random() * CANVAS_HEIGHT; break;
      case 2: startX = Math.random() * CANVAS_WIDTH; startY = CANVAS_HEIGHT + 40; break;
      case 3: startX = -40; startY = Math.random() * CANVAS_HEIGHT; break;
    }

    // Increased homing probability to 30%
    const isHoming = Math.random() < 0.3;
    const color = Math.random() < 0.5 ? PlayerColor.RED : PlayerColor.BLUE;
    
    const randomTarget = state.players[Math.floor(Math.random() * state.players.length)];
    const targetX = randomTarget.pos.x + (Math.random() - 0.5) * 100;
    const targetY = randomTarget.pos.y + (Math.random() - 0.5) * 100;

    const angle = Math.atan2(targetY - startY, targetX - startX);
    const speed = isHoming ? BULLET_SPEED_HOMING : BULLET_SPEED_NORMAL;

    state.bullets.push({
      id: state.bulletIdCounter++,
      pos: { x: startX, y: startY },
      velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
      radius: BULLET_RADIUS,
      color: color,
      type: isHoming ? BulletType.HOMING : BulletType.NORMAL,
      lifetime: BULLET_LIFETIME,
      isHoming: isHoming,
      angle: angle
    });
  };

  const spawnZone = (state: any) => {
    const width = 200 + Math.random() * 200;
    const height = 200 + Math.random() * 200;
    const x = Math.random() * (CANVAS_WIDTH - width);
    const y = Math.random() * (CANVAS_HEIGHT - height);
    const color = Math.random() < 0.5 ? PlayerColor.RED : PlayerColor.BLUE;

    state.zones.push({
      id: state.zoneIdCounter++,
      x, y, width, height,
      color,
      state: 'WARNING',
      timer: 0
    });
  };

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="bg-slate-900 shadow-2xl rounded-lg border border-slate-700 cursor-crosshair mx-auto w-full max-w-full max-h-[85vh] object-contain block"
    />
  );
};
