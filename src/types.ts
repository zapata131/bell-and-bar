export type Unit = 'kg' | 'lbs' | 'res';
export type WorkoutType = 'strength' | 'amrap';
export type TabId = 'train' | 'history' | 'data';
export type HistoryTabId = 'prog' | 'log';
export type ChartMetric = 'e1' | 'top' | 'vol' | 'reps' | 'rd' | 'aw';

export interface SeedPerformance {
  sets: [number, number][];
  note?: string;
}

export interface Exercise {
  id: string;
  name: string;
  sets?: number;
  reps?: string;
  weight?: number;
  unit?: Unit;
  rest?: number;
  note?: string;
  seed?: SeedPerformance | null;
}

export interface WorkoutDay {
  id: string;
  name: string;
  dur?: number;
  exercises: Exercise[];
}

export interface ProgramMode {
  id: string;
  name: string;
  type: WorkoutType;
  female?: boolean;
  days: WorkoutDay[];
}

export interface SetRow {
  w: number;
  r: number;
  done: boolean;
  edited?: boolean;
  warmup?: boolean;
}

export interface ExerciseSessionState {
  unit: Unit;
  note: string;
  rest: number;
  rows: SetRow[];
}

export type FeelScore = 1 | 2 | 3 | 4 | 5;

export interface StrengthSession {
  started: number;
  activeAt?: number;
  ex: Record<string, ExerciseSessionState>;
  extra?: Exercise[];
  feel?: FeelScore;
  sessionNote?: string;
}

export interface AmrapFired {
  half?: number;
  min?: number;
  end?: number;
}

export interface AmrapSession {
  started: number;
  activeAt?: number;
  dur: number;
  left: number;
  endAt: number | null;
  fired: AmrapFired;
  rounds: number;
  checks: Record<string, boolean>;
  partial: string;
  w: number;
  unit: 'kg' | 'lbs';
  note: string;
  feel?: FeelScore;
  sessionNote?: string;
  /** Legacy string weight field from older versions */
  weight?: string;
}

export type Session = StrengthSession | AmrapSession;

export interface LoggedSet {
  w: number;
  r: number;
  warmup?: boolean;
}

export interface LoggedStrengthEntry {
  name: string;
  unit: Unit;
  note: string;
  sets: LoggedSet[];
}

export interface StrengthHistoryEntry {
  id: string;
  ts: number;
  type: 'strength';
  modeId: string;
  modeName: string;
  dayId: string;
  dayName: string;
  entries: LoggedStrengthEntry[];
  feel?: FeelScore;
  sessionNote?: string;
}

export interface AmrapHistoryEntry {
  id: string;
  ts: number;
  type: 'amrap';
  modeId: string;
  modeName: string;
  dayId: string;
  dayName: string;
  rounds: number;
  partial: string;
  weight: string;
  note: string;
  dur: number;
  elapsed: number;
  items: string[];
  feel?: FeelScore;
  sessionNote?: string;
}

export type HistoryEntry = StrengthHistoryEntry | AmrapHistoryEntry;

export interface AppSettings {
  sound: boolean;
  vibrate: boolean;
  wakeLock?: boolean;
  barKg?: number;
  barLbs?: number;
}

export interface AppState {
  v: number;
  settings: AppSettings;
  sel: Record<string, string>;
  sessions: Record<string, Session>;
  history: HistoryEntry[];
  modes: ProgramMode[];
  activeMode?: string;
  glutesSeeded?: boolean;
  lauraV2?: boolean;
  lauraV3?: boolean;
  kbWSeeded?: boolean;
  kbWV2?: boolean;
  installTracked?: boolean;
}

export interface RestTimerState {
  end: number;
  total: number;
  label: string;
}

export interface ExerciseViewState {
  k: string;
  n: string;
  amrap?: boolean;
}

export interface UiState {
  ill: string | null;
  tab: TabId;
  htab: HistoryTabId;
  open: string | null;
  edit: boolean;
  summary: boolean;
  exView: ExerciseViewState | null;
  cm: ChartMetric;
  cp: number | null;
  fp: number | null;
  openLog: string | null;
  editLog: string | null;
  rest: RestTimerState | null;
}

export interface LastPerformance {
  sets: [number, number][];
  unit: Unit;
  note: string;
  ts: number | null;
}
