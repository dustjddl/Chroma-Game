import { PlayerColor } from './types';

// Canvas
export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;

// Game Settings
export const GAME_DURATION_SEC = 300; // 5 minutes
export const FPS = 60; // Used for referenced calc, but main logic is now time-based

// Player
// Converted to pixels per second (approx old value * 60)
export const PLAYER_RADIUS = 24; 
export const PLAYER_SPEED = 450;   // px/sec
export const STUN_DURATION = 2.0;
export const INVINCIBLE_DURATION = 1.0;

// Colors
export const COLORS = {
  [PlayerColor.RED]: '#ef4444', // red-500
  [PlayerColor.BLUE]: '#3b82f6', // blue-500
  [PlayerColor.RED + '_BG']: 'rgba(239, 68, 68, 0.2)',
  [PlayerColor.BLUE + '_BG']: 'rgba(59, 130, 246, 0.2)',
  WHITE: '#ffffff',
  STUNNED: '#fbbf24', // amber-400
  ZOMBIE_SKIN: '#84cc16', // lime-500 (Rotten skin)
  SURVIVOR_SKIN: '#fca5a5', // Skin tone base
};

// Bullets (Zombies)
export const BULLET_RADIUS = 14; // Slightly larger for zombie sprites
export const BULLET_SPEED_NORMAL = 300; // px/sec
export const BULLET_SPEED_HOMING = 240; // px/sec
export const BULLET_LIFETIME = 8.0;     // Seconds
export const HOMING_STOP_DISTANCE = 300;
export const HOMING_TURN_SPEED = 3.0;   // Rad/sec

// Zones
export const ZONE_WARNING_DURATION = 1.5; // Seconds
export const ZONE_ACTIVE_DURATION = 0.5;  // Seconds

// Spawning Rates (Seconds)
export const SPAWN_INTERVAL_INITIAL = 1.0; 
export const SPAWN_INTERVAL_MIN = 0.15;
export const DIFFICULTY_RAMP_INTERVAL = 30; // Seconds