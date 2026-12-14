import { screen } from '@testing-library/react';
import Scan from '../pages/visitor/Scan';
import { fakeResponse, makeUser, mockApi, renderAt, signInAs } from './utils';

const route = { route: '/scan/a1', path: '/scan/:artifactId' };

describe('Scan page (artifact QR codes)', () => {
  beforeEach(() => signInAs(makeUser('VISITOR')));

  it('goes straight to the riddle when the scanned object is the open step', async () => {
    mockApi({ 'GET /me/scan/a1': () => ({ status: 'OPEN', questId: 'q1', questTitle: 'Welcome to the GEM', stepId: 's2' }) });
    renderAt(<Scan />, route);
    expect(await screen.findByText('/me/quests/q1/steps/s2')).toBeInTheDocument();
  });

  it('says the object comes later and names the next stop when it is locked', async () => {
    mockApi({
      'GET /me/scan/a1': () => ({ status: 'LOCKED', questId: 'q1', questTitle: 'Welcome to the GEM', nextZone: 'Grand Staircase', started: false }),
    });
    renderAt(<Scan />, route);
    expect(await screen.findByRole('heading', { name: 'Not this one yet' })).toBeInTheDocument();
    expect(screen.getByText(/Your next stop: Grand Staircase/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the trail' })).toHaveAttribute('href', '/me/quests/q1');
  });

  it('says the trail started when the scan started it on a later object', async () => {
    mockApi({
      'GET /me/scan/a1': () => ({ status: 'LOCKED', questId: 'q1', questTitle: 'Kings on the Stairs', nextZone: 'Grand Hall', started: true }),
    });
    renderAt(<Scan />, route);
    expect(await screen.findByRole('heading', { name: 'Trail started' })).toBeInTheDocument();
    expect(screen.getByText(/Your first stop: Grand Hall/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the trail' })).toHaveAttribute('href', '/me/quests/q1');
  });

  it('explains a code that is not on any trail', async () => {
    mockApi({ 'GET /me/scan/a1': () => fakeResponse({ error: { code: 'ARTIFACT_NOT_ON_TRAIL', message: 'x' } }, 404) });
    renderAt(<Scan />, route);
    expect(await screen.findByRole('heading', { name: 'This code isn’t on a trail' })).toBeInTheDocument();
  });
});
