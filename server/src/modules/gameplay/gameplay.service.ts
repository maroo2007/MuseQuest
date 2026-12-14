import { Prisma, type EventType } from '@prisma/client';
import { RESULT_MESSAGES, matchAnswer, type MatchResult } from '../../lib/answerMatcher';
import { certificateCode } from '../../lib/codes';
import { cairoDate, cairoDayStart } from '../../lib/dates';
import { conflict, forbidden, notFound } from '../../lib/errors';
import { prisma } from '../../lib/prisma';
import type { AuthUser } from '../../types/express';
import { broadcastLeaderboards, emitActivity, notifyUser } from '../../realtime';
import { getTotalPoints, getUserStanding } from '../leaderboard/leaderboard.service';

// Game rules (master doc 5), enforced here on the server only.
export const POINTS_PER_STEP = 100;
export const NO_HINT_BONUS = 50;

export type StepState = 'SOLVED' | 'OPEN' | 'LOCKED';

const questInclude = {
  museum: { select: { id: true, name: true, slug: true, isActive: true, coverUrl: true } },
  badge: { select: { id: true, name: true, imageUrl: true } },
  steps: {
    orderBy: { position: 'asc' },
    include: {
      artifact: {
        select: {
          id: true,
          name: true,
          zone: true,
          facts: true,
          photos: { orderBy: [{ isCover: 'desc' }, { createdAt: 'asc' }], take: 1, select: { url: true, altText: true } },
        },
      },
    },
  },
} satisfies Prisma.QuestInclude;

type QuestFull = Prisma.QuestGetPayload<{ include: typeof questInclude }>;
type StepFull = QuestFull['steps'][number];

export function isPlayable(quest: { status: string; museum: { isActive: boolean } }) {
  return quest.status === 'PUBLISHED' && quest.museum.isActive;
}

/** SOLVED if completed; OPEN if every earlier step is solved; LOCKED otherwise. */
export function computeStates(steps: { id: string }[], solved: Set<string>): StepState[] {
  let blocked = false;
  return steps.map((s) => {
    if (solved.has(s.id)) return 'SOLVED';
    if (blocked) return 'LOCKED';
    blocked = true;
    return 'OPEN';
  });
}

export function nextUnsolvedStepId(steps: { id: string }[], solved: Set<string>): string | null {
  return steps.find((s) => !solved.has(s.id))?.id ?? null;
}

function photoOf(step: StepFull) {
  const p = step.artifact.photos[0];
  return p ? { url: p.url, altText: p.altText } : null;
}

function nextClueFor(steps: StepFull[], index: number): string | null {
  const step = steps[index];
  if (step.nextClue) return step.nextClue;
  const next = steps[index + 1];
  return next ? `Head to: ${next.artifact.zone}` : null;
}

async function loadQuest(questId: string): Promise<QuestFull | null> {
  return prisma.quest.findUnique({ where: { id: questId }, include: questInclude });
}

async function loadProgress(userId: string, questId: string) {
  return prisma.questProgress.findUnique({
    where: { userId_questId: { userId, questId } },
    include: {
      completions: { select: { stepId: true, pointsAwarded: true, usedHint: true, completedAt: true } },
      hintsUsed: { select: { stepId: true } },
    },
  });
}

// ---------------------------------------------------------------- start

export async function startQuest(userId: string, questId: string) {
  const quest = await loadQuest(questId);
  if (!quest || !isPlayable(quest)) throw notFound('This trail is not available', 'QUEST_NOT_FOUND');

  let created = false;
  let progress = await prisma.questProgress.findUnique({ where: { userId_questId: { userId, questId } } });
  if (!progress) {
    try {
      progress = await prisma.questProgress.create({ data: { userId, questId } });
      created = true;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        progress = await prisma.questProgress.findUniqueOrThrow({ where: { userId_questId: { userId, questId } } });
      } else {
        throw err;
      }
    }
  }
  const solved = new Set(
    (await prisma.stepCompletion.findMany({ where: { progressId: progress.id }, select: { stepId: true } })).map(
      (c) => c.stepId,
    ),
  );
  const firstStepId = nextUnsolvedStepId(quest.steps, solved) ?? quest.steps.at(-1)?.id ?? null;
  return {
    created,
    body: {
      progress: {
        id: progress.id,
        questId: progress.questId,
        status: progress.status,
        points: progress.points,
        startedAt: progress.startedAt,
      },
      firstStepId,
    },
  };
}

// ---------------------------------------------------------------- my progress

export async function myProgress(userId: string) {
  const [progresses, badges, certificates, totals] = await Promise.all([
    prisma.questProgress.findMany({
      where: { userId },
      orderBy: { lastActivityAt: 'desc' },
      include: {
        completions: { select: { stepId: true } },
        quest: {
          select: {
            id: true,
            title: true,
            museum: { select: { name: true, slug: true, coverUrl: true } },
            steps: { orderBy: { position: 'asc' }, select: { id: true } },
          },
        },
      },
    }),
    prisma.userBadge.findMany({
      where: { userId },
      orderBy: { awardedAt: 'desc' },
      include: { badge: { select: { id: true, name: true, imageUrl: true, quest: { select: { title: true } } } } },
    }),
    prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: 'desc' },
      include: {
        quest: {
          select: {
            id: true,
            title: true,
            museum: { select: { name: true } },
            steps: { orderBy: { position: 'desc' }, take: 1, select: { id: true } },
          },
        },
      },
    }),
    getUserStanding(userId),
  ]);

  const certByQuest = new Map(certificates.map((c) => [c.questId, c]));
  const inProgress = [];
  const completed = [];
  for (const p of progresses) {
    const steps = p.quest.steps;
    const solved = new Set(p.completions.map((c) => c.stepId));
    const museum = { name: p.quest.museum.name, slug: p.quest.museum.slug };
    if (p.status === 'COMPLETED') {
      completed.push({
        questId: p.questId,
        title: p.quest.title,
        museum,
        points: p.points,
        completedAt: p.completedAt,
        certificateCode: certByQuest.get(p.questId)?.code ?? null,
        lastStepId: steps.at(-1)?.id ?? null,
      });
    } else {
      inProgress.push({
        questId: p.questId,
        title: p.quest.title,
        museum,
        solved: solved.size,
        total: steps.length,
        points: p.points,
        nextStepId: nextUnsolvedStepId(steps, solved),
        lastActivityAt: p.lastActivityAt,
        coverUrl: p.quest.museum.coverUrl,
      });
    }
  }
  completed.sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0));

  return {
    totalPoints: totals.points,
    rank: totals.rank,
    inProgress,
    completed,
    badges: badges.map((b) => ({
      id: b.badge.id,
      name: b.badge.name,
      imageUrl: b.badge.imageUrl,
      questTitle: b.badge.quest.title,
      awardedAt: b.awardedAt,
    })),
    certificates: certificates.map((c) => ({
      code: c.code,
      questId: c.questId,
      questTitle: c.quest.title,
      museumName: c.quest.museum.name,
      issuedAt: c.issuedAt,
      lastStepId: c.quest.steps[0]?.id ?? null,
    })),
  };
}

// ---------------------------------------------------------------- certificates

export async function certificateDto(where: Prisma.CertificateWhereUniqueInput) {
  const c = await prisma.certificate.findUnique({
    where,
    include: {
      user: { select: { displayName: true } },
      quest: {
        select: {
          title: true,
          museum: { select: { name: true } },
          badge: { select: { name: true, imageUrl: true } },
          _count: { select: { steps: true } },
        },
      },
    },
  });
  if (!c) return null;
  const progress = await prisma.questProgress.findUnique({
    where: { userId_questId: { userId: c.userId, questId: c.questId } },
    select: { points: true },
  });
  return {
    code: c.code,
    issuedAt: c.issuedAt,
    visitorName: c.user.displayName,
    questTitle: c.quest.title,
    museumName: c.quest.museum.name,
    stepCount: c.quest._count.steps,
    points: progress?.points ?? 0,
    badge: { name: c.quest.badge?.name ?? c.quest.title, imageUrl: c.quest.badge?.imageUrl ?? null },
  };
}

export async function myCertificate(userId: string, code: string) {
  const cert = await prisma.certificate.findUnique({ where: { code }, select: { userId: true } });
  if (!cert || cert.userId !== userId) throw notFound('Certificate not found', 'CERTIFICATE_NOT_FOUND');
  return certificateDto({ code });
}

// ---------------------------------------------------------------- trail view

export async function trailView(userId: string, questId: string) {
  const [quest, progress] = await Promise.all([loadQuest(questId), loadProgress(userId, questId)]);
  if (!quest || !progress) throw notFound('Start this trail first', 'QUEST_NOT_STARTED');
  const byStep = new Map(progress.completions.map((c) => [c.stepId, c]));
  const solved = new Set(byStep.keys());
  const states = computeStates(quest.steps, solved);
  const cert = await prisma.certificate.findUnique({
    where: { userId_questId: { userId, questId } },
    select: { code: true, issuedAt: true },
  });

  return {
    quest: {
      id: quest.id,
      title: quest.title,
      description: quest.description,
      stepCount: quest.steps.length,
      isPublished: isPlayable(quest),
      museum: { name: quest.museum.name, slug: quest.museum.slug },
      badge: { name: quest.badge?.name ?? quest.title, imageUrl: quest.badge?.imageUrl ?? null },
    },
    progress: {
      status: progress.status,
      points: progress.points,
      solved: solved.size,
      startedAt: progress.startedAt,
      completedAt: progress.completedAt,
    },
    steps: quest.steps.map((s, i) => {
      const state = states[i];
      if (state === 'LOCKED') return { id: s.id, position: s.position, state };
      if (state === 'OPEN') return { id: s.id, position: s.position, state, zone: s.artifact.zone };
      const c = byStep.get(s.id)!;
      return {
        id: s.id,
        position: s.position,
        state,
        artifactName: s.artifact.name,
        zone: s.artifact.zone,
        pointsAwarded: c.pointsAwarded,
        usedHint: c.usedHint,
        photoUrl: s.artifact.photos[0]?.url ?? null,
      };
    }),
    certificate: cert ? { code: cert.code, issuedAt: cert.issuedAt } : null,
  };
}

// ---------------------------------------------------------------- riddle, hint, answer

interface PlayContext {
  quest: QuestFull;
  progress: NonNullable<Awaited<ReturnType<typeof loadProgress>>>;
  step: StepFull;
  index: number;
  state: StepState;
  solved: Set<string>;
  hintUsed: boolean;
}

async function playContext(userId: string, questId: string, stepId: string): Promise<PlayContext> {
  const [quest, progress] = await Promise.all([loadQuest(questId), loadProgress(userId, questId)]);
  if (!quest || !progress) throw notFound('Start this trail first', 'QUEST_NOT_STARTED');
  const index = quest.steps.findIndex((s) => s.id === stepId);
  if (index < 0) throw notFound('Step not found', 'STEP_NOT_FOUND');
  const solved = new Set(progress.completions.map((c) => c.stepId));
  const state = computeStates(quest.steps, solved)[index];
  return {
    quest,
    progress,
    step: quest.steps[index],
    index,
    state,
    solved,
    hintUsed: progress.hintsUsed.some((h) => h.stepId === stepId),
  };
}

/** A step can be played only when it is open and the trail is published. No riddle text otherwise. */
function assertPlayable(ctx: PlayContext) {
  if (ctx.state === 'LOCKED') throw forbidden('Solve the earlier steps first', 'STEP_LOCKED');
  if (ctx.state === 'OPEN' && !isPlayable(ctx.quest)) {
    throw forbidden('This trail is paused by the museum for now', 'QUEST_UNPUBLISHED');
  }
}

async function logEvent(user: AuthUser, ctx: PlayContext, type: EventType, createdAt = new Date()) {
  const ev = await prisma.activityEvent.create({
    data: { museumId: ctx.quest.museumId, userId: user.id, stepId: ctx.step.id, type, createdAt },
    select: { id: true, createdAt: true },
  });
  emitActivity(ctx.quest.museumId, {
    id: ev.id.toString(),
    type,
    createdAt: ev.createdAt,
    visitorName: user.displayName,
    artifactName: ctx.step.artifact.name,
    questTitle: ctx.quest.title,
  });
}

async function touch(progressId: string) {
  await prisma.questProgress.update({ where: { id: progressId }, data: { lastActivityAt: new Date() } });
}

function solvedInfo(ctx: PlayContext) {
  const c = ctx.progress.completions.find((x) => x.stepId === ctx.step.id);
  if (!c) return null;
  return {
    artifactName: ctx.step.artifact.name,
    fact: ctx.step.artifact.facts,
    pointsAwarded: c.pointsAwarded,
    nextClue: nextClueFor(ctx.quest.steps, ctx.index),
    photo: photoOf(ctx.step),
  };
}

export async function openStep(user: AuthUser, questId: string, stepId: string) {
  const ctx = await playContext(user.id, questId, stepId);
  assertPlayable(ctx);

  if (ctx.state === 'OPEN') {
    // RIDDLE_OPENED is logged once per visitor per step per (Cairo) day.
    const since = cairoDayStart(cairoDate());
    const already = await prisma.activityEvent.findFirst({
      where: { userId: user.id, stepId, type: 'RIDDLE_OPENED', createdAt: { gte: since } },
      select: { id: true },
    });
    if (!already) await logEvent(user, ctx, 'RIDDLE_OPENED');
    await touch(ctx.progress.id);
  }

  const isSolved = ctx.state === 'SOLVED';
  const isLast = ctx.index === ctx.quest.steps.length - 1;
  const certificate =
    isLast && ctx.progress.status === 'COMPLETED'
      ? await certificateDto({ userId_questId: { userId: user.id, questId } })
      : null;

  return {
    step: {
      id: ctx.step.id,
      position: ctx.step.position,
      riddle: ctx.step.riddle,
      zone: ctx.step.artifact.zone,
      hint: ctx.hintUsed ? ctx.step.hint : null,
      hintUsed: ctx.hintUsed,
      solved: isSolved,
      solvedInfo: isSolved ? solvedInfo(ctx) : null,
    },
    quest: {
      id: ctx.quest.id,
      title: ctx.quest.title,
      stepCount: ctx.quest.steps.length,
      museumName: ctx.quest.museum.name,
    },
    nextStepId: isSolved ? (ctx.quest.steps[ctx.index + 1]?.id ?? null) : null,
    certificate,
  };
}

export async function revealHint(user: AuthUser, questId: string, stepId: string) {
  const ctx = await playContext(user.id, questId, stepId);
  assertPlayable(ctx);
  if (ctx.state === 'SOLVED') throw conflict('You already solved this step', 'STEP_ALREADY_SOLVED');

  // Charged once: the composite primary key makes a second reveal a no-op.
  const inserted = await prisma.hintUse.createMany({
    data: [{ progressId: ctx.progress.id, stepId }],
    skipDuplicates: true,
  });
  if (inserted.count === 1) await logEvent(user, ctx, 'HINT_USED');
  await touch(ctx.progress.id);
  return { hint: ctx.step.hint };
}

export async function submitAnswer(user: AuthUser, questId: string, stepId: string, answer: string) {
  const ctx = await playContext(user.id, questId, stepId);
  assertPlayable(ctx);
  if (ctx.state === 'SOLVED') throw conflict('You already solved this step', 'STEP_ALREADY_SOLVED');

  // Accepted answers stay on the server; only the normalized forms are compared.
  const accepted = await prisma.artifactAnswer.findMany({
    where: { artifactId: ctx.step.artifact.id },
    select: { normalized: true },
  });
  const result: MatchResult = matchAnswer(
    answer,
    accepted.map((a) => a.normalized),
  );

  if (result !== 'CORRECT') {
    await logEvent(user, ctx, result === 'CLOSE' ? 'ANSWER_CLOSE' : 'ANSWER_WRONG');
    await touch(ctx.progress.id);
    return { result, message: RESULT_MESSAGES[result] };
  }

  const pointsAwarded = POINTS_PER_STEP + (ctx.hintUsed ? 0 : NO_HINT_BONUS);
  const totalSteps = ctx.quest.steps.length;
  const now = new Date();

  let outcome: { completed: boolean; badgeAwarded: boolean; eventIds: { id: bigint; type: EventType; createdAt: Date }[] };
  try {
    outcome = await prisma.$transaction(async (tx) => {
      await tx.stepCompletion.create({
        data: { progressId: ctx.progress.id, stepId, usedHint: ctx.hintUsed, pointsAwarded, completedAt: now },
      });
      const solvedCount = await tx.stepCompletion.count({ where: { progressId: ctx.progress.id } });
      const completed = solvedCount >= totalSteps;
      await tx.questProgress.update({
        where: { id: ctx.progress.id },
        data: {
          points: { increment: pointsAwarded },
          lastActivityAt: now,
          ...(completed ? { status: 'COMPLETED', completedAt: now } : {}),
        },
      });
      const events = [
        await tx.activityEvent.create({
          data: { museumId: ctx.quest.museumId, userId: user.id, stepId, type: 'STEP_SOLVED', createdAt: now },
          select: { id: true, type: true, createdAt: true },
        }),
      ];
      let badgeAwarded = false;
      if (completed) {
        if (ctx.quest.badge) {
          const b = await tx.userBadge.createMany({
            data: [{ userId: user.id, badgeId: ctx.quest.badge.id, awardedAt: now }],
            skipDuplicates: true,
          });
          badgeAwarded = b.count === 1;
        }
        const existing = await tx.certificate.findUnique({
          where: { userId_questId: { userId: user.id, questId } },
          select: { id: true },
        });
        if (!existing) {
          await tx.certificate.create({
            data: { code: certificateCode(), userId: user.id, questId, issuedAt: now },
          });
        }
        events.push(
          await tx.activityEvent.create({
            data: { museumId: ctx.quest.museumId, userId: user.id, stepId, type: 'QUEST_COMPLETED', createdAt: now },
            select: { id: true, type: true, createdAt: true },
          }),
        );
      }
      return { completed, badgeAwarded, eventIds: events };
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw conflict('You already solved this step', 'STEP_ALREADY_SOLVED');
    }
    throw err;
  }

  // After the transaction: live updates (leaderboards, staff feed, visitor notifications).
  for (const ev of outcome.eventIds) {
    emitActivity(ctx.quest.museumId, {
      id: ev.id.toString(),
      type: ev.type,
      createdAt: ev.createdAt,
      visitorName: user.displayName,
      artifactName: ctx.step.artifact.name,
      questTitle: ctx.quest.title,
    });
  }
  void broadcastLeaderboards(ctx.quest.museumId);
  if (outcome.completed) {
    if (outcome.badgeAwarded && ctx.quest.badge) {
      notifyUser(user.id, {
        kind: 'BADGE_EARNED',
        title: 'Badge earned',
        message: `You earned the "${ctx.quest.badge.name}" badge.`,
        link: '/me',
      });
    }
    notifyUser(user.id, {
      kind: 'QUEST_COMPLETED',
      title: 'Trail complete',
      message: `You finished "${ctx.quest.title}". Your certificate is ready.`,
      link: `/me/quests/${questId}/steps/${stepId}`,
    });
  }

  const [totalPoints, certificate] = await Promise.all([
    getTotalPoints(user.id),
    outcome.completed ? certificateDto({ userId_questId: { userId: user.id, questId } }) : Promise.resolve(null),
  ]);

  return {
    result: 'CORRECT' as const,
    message: RESULT_MESSAGES.CORRECT,
    pointsAwarded,
    totalPoints,
    artifactName: ctx.step.artifact.name,
    fact: ctx.step.artifact.facts,
    nextClue: nextClueFor(ctx.quest.steps, ctx.index),
    nextStepId: ctx.quest.steps[ctx.index + 1]?.id ?? null,
    questCompleted: outcome.completed,
    badge:
      outcome.completed && ctx.quest.badge
        ? { name: ctx.quest.badge.name, imageUrl: ctx.quest.badge.imageUrl }
        : null,
    certificate,
    photo: photoOf(ctx.step),
  };
}


// ---------------------------------------------------------------- QR scan

export type ScanResult =
  | { status: 'OPEN' | 'SOLVED'; questId: string; questTitle: string; stepId: string }
  | { status: 'LOCKED'; questId: string; questTitle: string; nextZone: string | null; started: boolean };

/**
 * Resolves the QR code beside an artifact to a step in one of the visitor's trails.
 * Picks, in order: the open step of a trail in progress; the first step of a trail not
 * started yet; a step already solved; a step still locked; a later step of a trail not
 * started yet. A trail not started yet is started by the scan; when the object is a later
 * step it stays locked (steps open in order) and the answer names the first zone. The
 * riddle itself still comes from openStep, so the lock and publish rules are the same as
 * for the Open riddle button.
 */
export async function scanArtifact(user: AuthUser, artifactId: string): Promise<ScanResult> {
  const steps = await prisma.questStep.findMany({
    where: { artifactId, quest: { status: 'PUBLISHED', museum: { isActive: true } } },
    orderBy: [{ quest: { publishedAt: 'asc' } }, { questId: 'asc' }],
    select: {
      id: true,
      quest: {
        select: {
          id: true,
          title: true,
          museum: { select: { name: true, slug: true } },
          steps: { orderBy: { position: 'asc' }, select: { id: true, artifact: { select: { zone: true } } } },
        },
      },
    },
  });
  if (!steps.length) throw notFound('This object is not on any trail right now', 'ARTIFACT_NOT_ON_TRAIL');

  const progress = await prisma.questProgress.findMany({
    where: { userId: user.id, questId: { in: steps.map((s) => s.quest.id) } },
    select: { questId: true, completions: { select: { stepId: true } } },
  });
  const solvedByQuest = new Map(progress.map((p) => [p.questId, new Set(p.completions.map((c) => c.stepId))]));

  const candidates = steps.map((s) => {
    const solved = solvedByQuest.get(s.quest.id) ?? null;
    const index = s.quest.steps.findIndex((x) => x.id === s.id);
    return { step: s, quest: s.quest, solved, isFirst: index === 0, state: solved ? computeStates(s.quest.steps, solved)[index] : null };
  });

  const open = candidates.find((c) => c.state === 'OPEN');
  if (open) return { status: 'OPEN', questId: open.quest.id, questTitle: open.quest.title, stepId: open.step.id };

  const startable = candidates.find((c) => c.state === null && c.isFirst);
  if (startable) {
    await startQuest(user.id, startable.quest.id);
    return { status: 'OPEN', questId: startable.quest.id, questTitle: startable.quest.title, stepId: startable.step.id };
  }

  const solved = candidates.find((c) => c.state === 'SOLVED');
  if (solved) return { status: 'SOLVED', questId: solved.quest.id, questTitle: solved.quest.title, stepId: solved.step.id };

  const locked = candidates.find((c) => c.state === 'LOCKED');
  if (locked) {
    const next = locked.quest.steps.find((x) => !locked.solved!.has(x.id));
    return {
      status: 'LOCKED',
      questId: locked.quest.id,
      questTitle: locked.quest.title,
      nextZone: next?.artifact.zone ?? null,
      started: false,
    };
  }

  const later = candidates[0];
  await startQuest(user.id, later.quest.id);
  return {
    status: 'LOCKED',
    questId: later.quest.id,
    questTitle: later.quest.title,
    nextZone: later.quest.steps[0]?.artifact.zone ?? null,
    started: true,
  };
}
