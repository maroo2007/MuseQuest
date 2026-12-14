import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Lightbulb, Lock, MapPin, PauseCircle } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import type { TrailView } from '../../lib/types';
import { fmtNum, img } from '../../lib/format';
import { BadgeSeal } from '../../components/BadgeSeal';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/States';
import { usePageTitle } from '../../lib/usePageTitle';

export default function Trail() {
  const { questId = '' } = useParams();
  const reduce = useReducedMotion();
  const q = useQuery({ queryKey: ['me', 'quest', questId], queryFn: () => api<TrailView>(`/me/quests/${questId}`) });
  usePageTitle(q.data?.quest.title ?? 'Trail');

  if (q.isError) {
    const notStarted = q.error instanceof ApiError && q.error.status === 404;
    return (
      <div className="wrap page-pad">
        {notStarted ? (
          <EmptyState title="You haven’t started this trail" action={<Link to="/museums" className="btn btn--sm">Find it in Museums</Link>}>
            Open the museum page and press Start trail first.
          </EmptyState>
        ) : (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        )}
      </div>
    );
  }
  if (!q.data)
    return (
      <div className="wrap page-pad">
        <LoadingBlock lines={10} />
      </div>
    );

  const { quest, progress, steps, certificate } = q.data;
  const solved = progress.solved;
  const done = progress.status === 'COMPLETED';
  const fraction = quest.stepCount ? solved / quest.stepCount : 0;

  return (
    <div className="trail">
      <section className="trail__head">
        <div className="wrap trail__head-inner">
          <div>
            <nav aria-label="Breadcrumb" className="crumbs crumbs--dark">
              <Link to="/me">My quests</Link>
              <span aria-hidden="true">/</span>
              <Link to={`/museums/${quest.museum.slug}`}>{quest.museum.name}</Link>
            </nav>
            <h1>{quest.title}</h1>
            <p>{quest.description}</p>
          </div>
          <div className="trail__score">
            <BadgeSeal name={quest.badge.name} imageUrl={quest.badge.imageUrl} size={84} dim={!done} />
            <dl>
              <div>
                <dt>Solved</dt>
                <dd className="num">
                  {solved}/{quest.stepCount}
                </dd>
              </div>
              <div>
                <dt>Points</dt>
                <dd className="num">{fmtNum(progress.points)}</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className="trail__progress" role="progressbar" aria-valuemin={0} aria-valuemax={quest.stepCount} aria-valuenow={solved} aria-label="Trail progress">
          <motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: fraction }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
        </div>
      </section>

      <div className="wrap page-pad">
        {!quest.isPublished && !done ? (
          <div className="notice notice--warn" style={{ marginBottom: 'var(--s-6)' }}>
            <PauseCircle aria-hidden="true" /> The museum has paused this trail. Your points are safe; new steps open again when it is back.
          </div>
        ) : null}
        {done && certificate ? (
          <div className="notice notice--ok" style={{ marginBottom: 'var(--s-6)' }}>
            <Check aria-hidden="true" />
            <span>
              Trail complete. <Link to={`/me/quests/${quest.id}/steps/${steps[steps.length - 1]?.id}`}>Open your certificate</Link> ({certificate.code}).
            </span>
          </div>
        ) : null}

        <ol className="steps" style={{ ['--done' as string]: fraction }}>
          {steps.map((s, i) => (
            <motion.li
              key={s.id}
              className={`step step--${s.state.toLowerCase()}`}
              initial={reduce ? false : { opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: Math.min(i, 6) * 0.04, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="step__node" aria-hidden="true">
                {s.state === 'SOLVED' ? <Check /> : s.state === 'LOCKED' ? <Lock /> : s.position}
              </span>
              {s.state === 'SOLVED' ? (
                <Link to={`/me/quests/${quest.id}/steps/${s.id}`} className="step__card">
                  {s.photoUrl ? <img className="step__thumb" src={img(s.photoUrl, 200)} alt="" loading="lazy" decoding="async" /> : null}
                  <span className="step__text">
                    <span className="step__label">Step {s.position} · solved</span>
                    <strong>{s.artifactName}</strong>
                    <span className="step__meta">
                      +{s.pointsAwarded} pts
                      {s.usedHint ? (
                        <>
                          {' '}
                          · <Lightbulb aria-hidden="true" /> hint used
                        </>
                      ) : null}
                    </span>
                  </span>
                </Link>
              ) : s.state === 'OPEN' ? (
                <div className="step__card step__card--open">
                  <span className="step__text">
                    <span className="step__label">Step {s.position} · your next riddle</span>
                    <strong>
                      <MapPin aria-hidden="true" /> {s.zone}
                    </strong>
                    <span className="step__meta">Walk to this zone, then scan the QR code beside the object or open the riddle here.</span>
                  </span>
                  <Link to={`/me/quests/${quest.id}/steps/${s.id}`} className="btn">
                    Open riddle <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <div className="step__card step__card--locked">
                  <span className="step__text">
                    <span className="step__label">Step {s.position}</span>
                    <span className="step__meta">Locked until the step before it is solved.</span>
                  </span>
                </div>
              )}
            </motion.li>
          ))}
        </ol>
      </div>
    </div>
  );
}
