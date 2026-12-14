import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Lock, QrCode } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import type { ScanResult } from '../../lib/types';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/States';
import { usePageTitle } from '../../lib/usePageTitle';

/**
 * Where an artifact's printed QR code leads. The server works out which trail step the
 * object is for this visitor; an open or solved step goes straight to its riddle page.
 */
export default function Scan() {
  usePageTitle('Scan');
  const { artifactId = '' } = useParams();
  const q = useQuery({
    queryKey: ['me', 'scan', artifactId],
    queryFn: () => api<ScanResult>(`/me/scan/${encodeURIComponent(artifactId)}`),
    staleTime: 0,
    gcTime: 0,
  });

  let body;
  if (q.isError) {
    body =
      q.error instanceof ApiError && q.error.status === 404 ? (
        <EmptyState
          icon={<QrCode aria-hidden="true" />}
          title="This code isn’t on a trail"
          action={
            <Link to="/me" className="btn btn--sm">
              Back to my quests
            </Link>
          }
        >
          The object you scanned isn’t part of any trail open right now.
        </EmptyState>
      ) : (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      );
  } else if (!q.data) {
    body = <LoadingBlock lines={4} label="Opening the riddle" />;
  } else {
    const r = q.data;
    if (r.status === 'OPEN' || r.status === 'SOLVED') {
      return <Navigate to={`/me/quests/${r.questId}/steps/${r.stepId}`} replace />;
    }
    body =
      r.status === 'LOCKED' ? (
        <EmptyState
          icon={<Lock aria-hidden="true" />}
          title="Not this one yet"
          action={
            <Link to={`/me/quests/${r.questId}`} className="btn btn--sm">
              Open the trail
            </Link>
          }
        >
          This object comes later in “{r.questTitle}”. Solve the steps before it first.
          {r.nextZone ? ` Your next stop: ${r.nextZone}.` : null}
        </EmptyState>
      ) : r.status === 'NOT_STARTED' ? (
        <EmptyState
          icon={<QrCode aria-hidden="true" />}
          title="Start the trail first"
          action={
            <Link to={`/museums/${r.museum.slug}`} className="btn btn--sm">
              See trails at {r.museum.name}
            </Link>
          }
        >
          This object is on the trail “{r.questTitle}”. Start it from the museum page, then come back to this code when you reach it.
        </EmptyState>
      ) : null;
  }
  return <div className="wrap page-pad">{body}</div>;
}
