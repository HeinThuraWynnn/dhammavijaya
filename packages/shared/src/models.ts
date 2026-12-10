export interface Book {
  id: string;
  collection: 'myanmar' | 'english';
  number: string;
  title: string;
  url: string;
  offline_download_allowed?: boolean;
  starter_library?: boolean;
  file_size_bytes?: number | null;
  content_version?: string | null;
  sha256?: string | null;
  distribution_clearance?: string | null;
}

export interface YouTubeTalk {
  id: string;
  kind: 'video' | 'playlist' | 'channel';
  youtube_id: string;
  title: string;
}

export interface Teaching {
  id: string;
  title: string;
  sourceUrl: string;
  status: string;
  review: string;
  permission: string;
  topics?: string[];
  excerpt?: string;
  locator?: string;
}

interface Session {
  id: string;
  kind: 'sitting' | 'walking';
  /** @deprecated Retained when reading older saved sessions. */
  samatha?: boolean;
  localDay: string;
  startedAt: number;
}

export interface ActiveSession extends Session {
  deadline: number;
}

export interface PracticeSession extends Session {
  endedAt: number;
  completed: boolean;
  note?: string;
}

export type MeritActivity = 'precepts' | 'reading' | 'offering' | 'listening' | 'sitting' | 'samatha';

export interface MeritEntry {
  id: string;
  day: string;
  activity: MeritActivity;
  detail?: string;
  note?: string;
}

export interface PracticeState {
  active: ActiveSession | null;
  history: PracticeSession[];
  merit?: MeritEntry[];
  meritRounds?: MeritRound[];
  meritActivities?: MeritPractice[];
}

export type MeritCategory = 'sila' | 'saddha' | 'viriya' | 'panna' | 'samadhi' | 'sati';
export interface MeritRound {
  id: string;
  day: string;
  startedAt: number;
  completedAt?: number;
}
export interface MeritPractice {
  id: string;
  day: string;
  category: MeritCategory;
  kind: 'precepts' | 'offering' | 'listening' | 'reading' | 'sitting' | 'walking';
  detail?: string;
  note?: string;
  roundId?: string;
  recordedAt: number;
}

export type LotusSeed = 'sila' | 'panna' | 'saddha' | 'viriya' | 'sati' | 'samadhi';
export type SeedDates = Partial<Record<LotusSeed, string>>;

export interface LotusFlower {
  day: string;
  large: boolean;
  origins: SeedDates;
  streak: number;
}

export interface LotusRecord {
  flowers: LotusFlower[];
  pending: SeedDates;
  today: ReadonlySet<LotusSeed>;
  best: number;
  streak: number;
}
