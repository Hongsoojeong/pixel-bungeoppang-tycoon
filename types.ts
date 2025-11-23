export enum GamePhase {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  REPORT = 'REPORT'
}

export enum Tool {
  KETTLE = 'KETTLE', // Batter
  SPOON = 'SPOON',   // Red Bean
  HANDLE = 'HANDLE', // Close/Open/Rotate
  PICK = 'PICK',     // Take out to tray
  BAG = 'BAG'        // Hand to customer
}

export enum MoldState {
  EMPTY = 'EMPTY',
  BATTER_BOTTOM = 'BATTER_BOTTOM', // First pour
  HAS_BEAN = 'HAS_BEAN',           // Bean added
  BATTER_TOP = 'BATTER_TOP',       // Second pour (Ready to close)
  CLOSED = 'CLOSED',               // Cooking
  OPEN = 'OPEN',                   // Opened (Cooked or Burnt)
}

export interface MoldData {
  id: number;
  state: MoldState;
  cookProgress: number; // 0 to 100+
  quality: 'RAW' | 'PERFECT' | 'BURNT';
}

export interface Customer {
  id: string;
  orderCount: number;
  patience: number; // 100 to 0
  maxPatience: number;
  state: 'WAITING' | 'LEAVING' | 'SERVED';
  dialogue: string;
}

export interface GameStats {
  money: number;
  reputation: number;
  servedCustomers: number;
  burntFish: number;
  perfectFish: number;
  day: number;
}