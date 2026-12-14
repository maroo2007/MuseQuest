import { screen } from '@testing-library/react';
import { PublicOnly, RequireAuth, RequireRole } from '../app/guards';
import { useUiStore } from '../stores/uiStore';
import { makeUser, renderAt, signInAs } from './utils';

jest.mock('../lib/socket', () => ({ useLive: () => undefined }));

describe('route guards', () => {
  beforeEach(() => useUiStore.setState({ toasts: [] }));

  // master doc test 19
  it('RequireAuth sends a signed-out visitor to Sign in with the page they wanted as next', () => {
    signInAs(null);
    renderAt(
      <RequireAuth>
        <p>secret trail</p>
      </RequireAuth>,
      { route: '/me/quests/abc?x=1', path: '/me/quests/:id' },
    );
    expect(screen.queryByText('secret trail')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(`/signin?next=${encodeURIComponent('/me/quests/abc?x=1')}`);
  });

  it('RequireAuth still on screen at /signin (page fading out) keeps next instead of wrapping it again', () => {
    signInAs(null);
    const next = encodeURIComponent('/scan/a1');
    renderAt(
      <RequireAuth>
        <p>secret trail</p>
      </RequireAuth>,
      { route: `/signin?next=${next}`, path: '/signin' },
    );
    expect(screen.getByTestId('location')).toHaveTextContent(`/signin?next=${next}`);
  });

  it('PublicOnly still on screen after leaving Sign in (page fading out) does not redirect again', () => {
    signInAs(makeUser('VISITOR'));
    renderAt(
      <PublicOnly>
        <p>sign in form</p>
      </PublicOnly>,
      { route: '/scan/a1', path: '/scan/:id' },
    );
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/scan\/a1$/);
  });

  // master doc test 20
  it('RequireRole sends a visitor away from a curator page to their own home with a notice', () => {
    signInAs(makeUser('VISITOR'));
    renderAt(
      <RequireAuth>
        <RequireRole roles={['CURATOR', 'SUPER_ADMIN']}>
          <p>curator dashboard</p>
        </RequireRole>
      </RequireAuth>,
      { route: '/staff/m1', path: '/staff/:museumId' },
    );
    expect(screen.queryByText('curator dashboard')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/me$/);
    expect(useUiStore.getState().toasts[0]?.title).toMatch(/don't have access/i);
  });

  it('RequireRole lets the right role through', () => {
    signInAs(makeUser('CURATOR'));
    renderAt(
      <RequireRole roles={['CURATOR', 'SUPER_ADMIN']}>
        <p>curator dashboard</p>
      </RequireRole>,
      { route: '/staff/m1', path: '/staff/:museumId' },
    );
    expect(screen.getByText('curator dashboard')).toBeInTheDocument();
  });
});
