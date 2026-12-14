// Response shapes of the MuseQuest API (docs/openapi.yaml is the full contract).
import type { EventType, Role } from '@musequest/shared';
import type { SessionUser } from '../stores/authStore';

export type { Page } from '@musequest/shared';

export interface Museum {
  id: string;
  name: string;
  slug: string;
  city: string;
  description: string;
  coverUrl: string | null;
  questCount: number;
  artifactCount: number;
  createdAt: string;
}

export interface Badge {
  name: string;
  imageUrl: string | null;
}

export interface PublicQuest {
  id: string;
  title: string;
  description: string;
  stepCount: number;
  badge: Badge;
  myStatus: null | 'IN_PROGRESS' | 'COMPLETED';
  mySolved: number | null;
}

export interface LeaderRow {
  rank: number;
  userId: string;
  displayName: string;
  points: number;
}

export interface Certificate {
  code: string;
  issuedAt: string;
  visitorName: string;
  questTitle: string;
  museumName: string;
  stepCount: number;
  points: number;
  badge: Badge;
}

export interface MyProgress {
  totalPoints: number;
  rank: number | null;
  inProgress: {
    questId: string;
    title: string;
    museum: { name: string; slug: string };
    solved: number;
    total: number;
    points: number;
    nextStepId: string | null;
    lastActivityAt: string;
    coverUrl: string | null;
  }[];
  completed: {
    questId: string;
    title: string;
    museum: { name: string; slug: string };
    points: number;
    completedAt: string;
    certificateCode: string;
    lastStepId: string;
  }[];
  badges: { id: string; name: string; imageUrl: string | null; questTitle: string; awardedAt: string }[];
  certificates: { code: string; questId: string; questTitle: string; museumName: string; issuedAt: string; lastStepId: string }[];
}

export type StepState = 'SOLVED' | 'OPEN' | 'LOCKED';

export interface TrailView {
  quest: {
    id: string;
    title: string;
    description: string;
    stepCount: number;
    isPublished: boolean;
    museum: { name: string; slug: string };
    badge: Badge;
  };
  progress: { status: 'IN_PROGRESS' | 'COMPLETED'; points: number; solved: number; startedAt: string; completedAt: string | null };
  steps: {
    id: string;
    position: number;
    state: StepState;
    artifactName?: string;
    zone?: string;
    pointsAwarded?: number;
    usedHint?: boolean;
    photoUrl?: string | null;
  }[];
  certificate: { code: string; issuedAt: string } | null;
}

export interface Photo {
  url: string;
  altText: string;
}

export interface SolvedInfo {
  artifactName: string;
  fact: string | null;
  pointsAwarded: number;
  nextClue: string | null;
  photo: Photo | null;
}

export interface RiddleView {
  step: {
    id: string;
    position: number;
    riddle: string;
    zone: string;
    hint: string | null;
    hintUsed: boolean;
    solved: boolean;
    solvedInfo: SolvedInfo | null;
  };
  quest: { id: string; title: string; stepCount: number; museumName: string };
  nextStepId: string | null;
  certificate: Certificate | null;
}

export interface AnswerResult {
  result: 'CORRECT' | 'CLOSE' | 'WRONG';
  message: string;
  pointsAwarded?: number;
  totalPoints?: number;
  artifactName?: string;
  fact?: string | null;
  nextClue?: string | null;
  nextStepId?: string | null;
  questCompleted?: boolean;
  badge?: Badge | null;
  certificate?: Certificate | null;
  photo?: Photo | null;
}

// ---- staff ----
export interface StaffMuseum {
  id: string;
  name: string;
  slug: string;
  city: string;
}

export interface ArtifactRow {
  id: string;
  name: string;
  zone: string;
  period: string | null;
  coverUrl: string | null;
  photoCount: number;
  answerCount: number;
  stepCount: number;
}

export interface ArtifactDetail {
  id: string;
  museumId: string;
  name: string;
  zone: string;
  description: string | null;
  facts: string | null;
  period: string | null;
  material: string | null;
  sourcesNote: string | null;
  photos: { id: string; url: string; altText: string; isCover: boolean }[];
  answers: { id: string; text: string; lang: 'EN' | 'AR' }[];
  stepCount: number;
}

export interface QuestRow {
  id: string;
  title: string;
  status: 'DRAFT' | 'PUBLISHED';
  stepCount: number;
  startedCount: number;
  badge: Badge;
  publishedAt: string | null;
  updatedAt: string;
}

export interface QuestDetail {
  id: string;
  museumId: string;
  title: string;
  description: string;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  badge: Badge;
  inProgressCount: number;
  steps: { id: string; position: number; artifactId: string; artifactName: string; riddle: string; hint: string; nextClue: string | null }[];
}

export interface Overview {
  cards: { riddleOpens: number; correctAnswers: number; activeVisitors: number; trailsCompleted: number; completionRate: number };
  opensAndSolvesPerDay: { date: string; opens: number; solves: number }[];
  topArtifacts: { artifactId: string; name: string; opens: number }[];
  stuckSteps: { stepId: string; position: number; questTitle: string; artifactName: string; wrong: number; hintRate: number; dropOff: number }[];
  funnel: { started: number; halfway: number; completed: number };
}

export interface FeedItem {
  id: string;
  type: EventType;
  createdAt: string;
  visitorName: string;
  artifactName: string | null;
  questTitle: string | null;
}

export interface VisitorRow {
  progressId: string;
  visitorName: string;
  questId: string;
  questTitle: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  solved: number;
  total: number;
  points: number;
  hintsUsed: number;
  startedAt: string;
  lastActivityAt: string;
}

export interface ReportRow {
  id: string;
  type: 'DAILY' | 'CUSTOM';
  rangeFrom: string;
  rangeTo: string;
  status: 'QUEUED' | 'RUNNING' | 'READY' | 'FAILED';
  createdAt: string;
  finishedAt: string | null;
  requestedBy: { displayName: string } | null;
}

export interface ReportDetail extends ReportRow {
  result: Overview | null;
  error: string | null;
}

// ---- admin ----
export interface AdminStats {
  totals: { museums: number; visitors: number; curators: number; questsPublished: number; stepsSolved: number; questsCompleted: number };
  signupsPerDay: { date: string; count: number }[];
  solvesPerDay: { date: string; count: number }[];
}

export interface JobsView {
  queues: { name: string; created: number; active: number; completed: number; failed: number; retry: number }[];
  recent: { id: string; name: string; state: string; createdOn: string; startedOn: string | null; completedOn: string | null; durationMs: number | null }[];
}

export type AdminUser = SessionUser;

export interface AdminMuseum extends Museum {
  isActive: boolean;
  curators: { id: string; displayName: string }[];
}

export type { Role, SessionUser };

/** GET /me/scan/:artifactId: which step of the visitor's trails a scanned object is. */
export type ScanResult =
  | { status: 'OPEN' | 'SOLVED'; questId: string; questTitle: string; stepId: string }
  /** started: this scan started the trail (the object is a later step, so it stays locked) */
  | { status: 'LOCKED'; questId: string; questTitle: string; nextZone: string | null; started: boolean };
