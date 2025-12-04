
export enum GameState {
  MENU = 'MENU',
  TUTORIAL = 'TUTORIAL',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum PlayerColor {
  RED = 'RED',
  BLUE = 'BLUE'
}

export enum BulletType {
  NORMAL = 'NORMAL',
  HOMING = 'HOMING'
}

export interface Point {
  x: number;
  y: number;
}

export interface Player {
  pos: Point;
  radius: number;
  color: PlayerColor;
  speed: number;
  isStunned: boolean;
  stunTimer: number; // in seconds
  invincibleTimer: number; // brief invincibility after hit
  facingAngle: number; // Angle in radians
}

export interface Bullet {
  id: number;
  pos: Point;
  velocity: Point;
  radius: number;
  color: PlayerColor;
  type: BulletType;
  lifetime: number;
  // Homing specifics
  isHoming?: boolean;
  angle?: number;
}

export interface Zone {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: PlayerColor;
  state: 'WARNING' | 'ACTIVE';
  timer: number; // Age in seconds
}

export interface HighScore {
  date: string;
  score: number;
  timeSurvived: string;
}