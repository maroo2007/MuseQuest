import { answerSchema } from '@musequest/shared';
import { Router } from 'express';
import { answerLimiter } from '../../config/rateLimits';
import { authenticate, requireRole } from '../../middleware/auth';
import { param, parse } from '../../middleware/validate';
import * as game from './gameplay.service';

// Visitor gameplay (master doc 11.5). Every query filters by req.user.id, never by
// an id sent from the client.
export const questsRouter = Router();
questsRouter.use(authenticate, requireRole('VISITOR'));

questsRouter.post('/:questId/start', async (req, res) => {
  const { created, body } = await game.startQuest(req.user!.id, param(req, 'questId'));
  res.status(created ? 201 : 200).json(body);
});

export const meRouter = Router();
meRouter.use(authenticate, requireRole('VISITOR'));

meRouter.get('/progress', async (req, res) => {
  res.json(await game.myProgress(req.user!.id));
});

meRouter.get('/quests/:questId', async (req, res) => {
  res.json(await game.trailView(req.user!.id, param(req, 'questId')));
});

meRouter.get('/quests/:questId/steps/:stepId', async (req, res) => {
  res.json(await game.openStep(req.user!, param(req, 'questId'), param(req, 'stepId')));
});

meRouter.post('/quests/:questId/steps/:stepId/hint', async (req, res) => {
  res.json(await game.revealHint(req.user!, param(req, 'questId'), param(req, 'stepId')));
});

meRouter.post('/quests/:questId/steps/:stepId/answer', answerLimiter, async (req, res) => {
  const { answer } = parse(answerSchema, req.body);
  res.json(await game.submitAnswer(req.user!, param(req, 'questId'), param(req, 'stepId'), answer));
});

// The QR code beside an artifact opens /scan/:artifactId in the app, which asks this
// endpoint which step of the visitor's trails that object is.
meRouter.get('/scan/:artifactId', async (req, res) => {
  res.json(await game.scanArtifact(req.user!, param(req, 'artifactId')));
});

meRouter.get('/certificates/:code', async (req, res) => {
  res.json({ certificate: await game.myCertificate(req.user!.id, param(req, 'code')) });
});
