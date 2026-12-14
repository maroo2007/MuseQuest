import request from 'supertest';
import { createArtifact, createQuest, createUser, gameFixture, login, makeApp, prisma } from './helpers';

const { app } = makeApp();
afterAll(() => prisma.$disconnect());

async function visitor() {
  const v = await createUser('VISITOR');
  const token = await login(app, v.email);
  return { visitor: v, auth: { Authorization: `Bearer ${token}` } };
}

const scan = (artifactId: string, auth: Record<string, string>) =>
  request(app).get(`/api/v1/me/scan/${artifactId}`).set(auth);

describe('scanning an artifact QR code', () => {
  it('scanning the first object of a trail starts it and points at the first riddle', async () => {
    const { quest, artifacts } = await gameFixture();
    const { visitor: v, auth } = await visitor();

    const res = await scan(artifacts.r2.id, auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'OPEN', questId: quest.id, questTitle: quest.title, stepId: quest.steps[0].id });
    expect(await prisma.questProgress.count({ where: { userId: v.id, questId: quest.id } })).toBe(1);

    // the scanned step can then be opened and answered for points as usual
    const base = `/api/v1/me/quests/${quest.id}/steps/${quest.steps[0].id}`;
    expect((await request(app).get(base).set(auth)).status).toBe(200);
    const answer = await request(app).post(`${base}/answer`).set(auth).send({ answer: 'Ramesses II' });
    expect(answer.body).toMatchObject({ result: 'CORRECT', pointsAwarded: 150 });
  });

  it('a later object of a trail not started yet starts the trail and names the first zone', async () => {
    const { quest, artifacts } = await gameFixture();
    const { visitor: v, auth } = await visitor();

    const res = await scan(artifacts.hat.id, auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'LOCKED', questId: quest.id, questTitle: quest.title, nextZone: 'Hall A', started: true });
    expect(JSON.stringify(res.body)).not.toContain('Riddle number');
    const progress = await prisma.questProgress.findMany({ where: { userId: v.id } });
    expect(progress.map((p) => [p.questId, p.status])).toEqual([[quest.id, 'IN_PROGRESS']]);

    // the trail is now started: step 1 is open as usual, step 3 stays locked
    const trail = await request(app).get(`/api/v1/me/quests/${quest.id}`).set(auth);
    expect(trail.body.steps.map((s: { state: string }) => s.state)).toEqual(['OPEN', 'LOCKED', 'LOCKED']);
    expect((await scan(artifacts.hat.id, auth)).body).toMatchObject({ status: 'LOCKED', started: false });
  });

  it('follows the trail: open, then solved; a step further on is locked and names the next zone', async () => {
    const { quest, artifacts } = await gameFixture();
    const { auth } = await visitor();
    const [s1, s2] = quest.steps;

    expect((await scan(artifacts.r2.id, auth)).body.status).toBe('OPEN');

    const locked = await scan(artifacts.hat.id, auth);
    expect(locked.body).toEqual({ status: 'LOCKED', questId: quest.id, questTitle: quest.title, nextZone: 'Hall A', started: false });
    expect(JSON.stringify(locked.body)).not.toContain('Riddle number');

    await request(app).post(`/api/v1/me/quests/${quest.id}/steps/${s1.id}/answer`).set(auth).send({ answer: 'ramses ii' });
    expect((await scan(artifacts.r2.id, auth)).body).toMatchObject({ status: 'SOLVED', stepId: s1.id });
    expect((await scan(artifacts.r3.id, auth)).body).toMatchObject({ status: 'OPEN', stepId: s2.id });
  });

  it('prefers the trail where the object is the open step when it is on several trails', async () => {
    const { museum, artifacts, quest: first } = await gameFixture();
    const extra = await createArtifact(museum.id, 'Sekhmet', ['Sekhmet']);
    const second = await createQuest(museum.id, [extra.id, artifacts.hat.id]);
    const { auth } = await visitor();

    // start the second trail and solve its first step, so Hatshepsut is open there but locked in the first
    await request(app).post(`/api/v1/quests/${second.id}/start`).set(auth);
    await request(app).post(`/api/v1/me/quests/${second.id}/steps/${second.steps[0].id}/answer`).set(auth).send({ answer: 'Sekhmet' });
    await request(app).post(`/api/v1/quests/${first.id}/start`).set(auth);

    const res = await scan(artifacts.hat.id, auth);
    expect(res.body).toMatchObject({ status: 'OPEN', questId: second.id, stepId: second.steps[1].id });
  });

  it('objects on no published trail, and unknown codes, are 404', async () => {
    const { museum } = await gameFixture();
    const loose = await createArtifact(museum.id, 'Loose statue', ['Loose statue']);
    const draftOnly = await createArtifact(museum.id, 'Draft statue', ['Draft statue']);
    await createQuest(museum.id, [draftOnly.id], 'DRAFT');
    const { auth } = await visitor();

    for (const id of [loose.id, draftOnly.id, 'not-a-real-code']) {
      const res = await scan(id, auth);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('ARTIFACT_NOT_ON_TRAIL');
    }
  });

  it('needs a signed-in visitor', async () => {
    const { artifacts } = await gameFixture();
    expect((await request(app).get(`/api/v1/me/scan/${artifacts.r2.id}`)).status).toBe(401);
    const curator = await createUser('CURATOR');
    const token = await login(app, curator.email);
    expect((await scan(artifacts.r2.id, { Authorization: `Bearer ${token}` })).status).toBe(403);
  });
});
