import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { answersListSchema, artifactSchema, type ArtifactInput } from '@musequest/shared';
import type { z } from 'zod';
import { ImagePlus, Plus, Star, Trash2, Upload, X, FlaskConical } from 'lucide-react';
import { api, ApiError, errorMessage } from '../../lib/api';
import type { ArtifactDetail, ArtifactRow, Page } from '../../lib/types';
import { img } from '../../lib/format';
import { useDebounced, useUrlState } from '../../lib/useUrlState';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { ArtifactQr } from '../../components/ArtifactQr';
import { TextAreaField, TextField } from '../../components/Field';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/States';
import { toast } from '../../stores/uiStore';
import { usePageTitle } from '../../lib/usePageTitle';

const PAGE_SIZE = 12;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function ArtifactForm({ initial, onSaved, museumId }: { initial?: ArtifactDetail; museumId: string; onSaved: (id: string) => void }) {
  const qc = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty, isValid },
  } = useForm<ArtifactInput>({
    resolver: zodResolver(artifactSchema),
    mode: 'onChange',
    defaultValues: initial
      ? {
          name: initial.name,
          zone: initial.zone,
          description: initial.description ?? '',
          facts: initial.facts ?? '',
          period: initial.period ?? '',
          material: initial.material ?? '',
          sourcesNote: initial.sourcesNote ?? '',
        }
      : undefined,
  });
  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      const res = initial
        ? await api<{ artifact: ArtifactDetail }>(`/staff/artifacts/${initial.id}`, { method: 'PATCH', body: v })
        : await api<{ artifact: ArtifactDetail }>(`/staff/museums/${museumId}/artifacts`, { method: 'POST', body: v });
      qc.invalidateQueries({ queryKey: ['staff', museumId, 'artifacts'] });
      qc.invalidateQueries({ queryKey: ['staff', 'artifact', res.artifact.id] });
      toast({ title: initial ? 'Artifact saved' : 'Artifact added', tone: 'ok' });
      onSaved(res.artifact.id);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setError('name', { message: 'This museum already has an artifact with that name.' });
      else setFormError(errorMessage(e));
    }
  });
  return (
    <form className="form-grid" onSubmit={onSubmit} noValidate>
      {formError ? <div className="notice notice--bad" role="alert">{formError}</div> : null}
      <div className="form-row">
        <TextField label="Name" required registration={register('name')} error={errors.name?.message} />
        <TextField label="Zone" required hint="Where it stands, e.g. Grand Staircase" registration={register('zone')} error={errors.zone?.message} />
      </div>
      <div className="form-row">
        <TextField label="Period or dynasty" registration={register('period')} error={errors.period?.message} />
        <TextField label="Material" registration={register('material')} error={errors.material?.message} />
      </div>
      <TextAreaField label="Short description" rows={3} registration={register('description')} error={errors.description?.message} />
      <TextAreaField label="Facts shown after a correct answer" rows={3} registration={register('facts')} error={errors.facts?.message} />
      <TextAreaField label="Sources" hint="Where the facts come from (optional)." rows={2} registration={register('sourcesNote')} error={errors.sourcesNote?.message} />
      <div className="form-actions">
        <button type="submit" className="btn" disabled={isSubmitting || !isValid || (!!initial && !isDirty)}>
          {isSubmitting ? 'Saving…' : initial ? 'Save changes' : 'Add artifact'}
        </button>
      </div>
    </form>
  );
}

function Photos({ a }: { a: ArtifactDetail }) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['staff', 'artifact', a.id] });
    qc.invalidateQueries({ queryKey: ['staff', a.museumId, 'artifacts'] });
  };
  const upload = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('file', file!);
      fd.append('altText', alt.trim());
      return api(`/staff/artifacts/${a.id}/photos`, { method: 'POST', body: fd });
    },
    onSuccess: () => {
      setFile(null);
      setAlt('');
      if (input.current) input.current.value = '';
      refresh();
      toast({ title: 'Photo uploaded', tone: 'ok' });
    },
    onError: (e) =>
      setErr(
        e instanceof ApiError && e.status === 415
          ? 'That file is not a JPEG, PNG or WebP image.'
          : e instanceof ApiError && e.status === 413
            ? 'That photo is larger than 5 MB.'
            : errorMessage(e),
      ),
  });
  const setCover = useMutation({
    mutationFn: (id: string) => api(`/staff/artifacts/${a.id}/photos/${id}`, { method: 'PATCH', body: { isCover: true } }),
    onSuccess: refresh,
    onError: (e) => toast({ title: 'Could not change the cover', message: errorMessage(e), tone: 'bad' }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/staff/artifacts/${a.id}/photos/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
    onError: (e) => toast({ title: 'Could not delete the photo', message: errorMessage(e), tone: 'bad' }),
  });

  const pick = (f: File | undefined) => {
    setErr(null);
    if (!f) return setFile(null);
    if (!TYPES.includes(f.type)) return setErr('Choose a JPEG, PNG or WebP image.');
    if (f.size > MAX_BYTES) return setErr('That photo is larger than 5 MB.');
    setFile(f);
  };
  const altErr = file && alt.trim().length < 3 ? 'Describe the photo in a few words.' : null;

  return (
    <div className="photos">
      {a.photos.length === 0 ? (
        <p className="muted">No photos yet. The cover photo appears on the trail and after a correct answer.</p>
      ) : (
        <ul className="photo-grid">
          {a.photos.map((p) => (
            <li key={p.id} className={p.isCover ? 'is-cover' : undefined}>
              <img src={img(p.url, 400)} alt={p.altText} loading="lazy" decoding="async" />
              <div className="photo-grid__bar">
                {p.isCover ? (
                  <span className="tag tag--sun">
                    <Star aria-hidden="true" /> Cover
                  </span>
                ) : (
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => setCover.mutate(p.id)}>
                    Make cover
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Delete photo: ${p.altText}`}
                  onClick={() => {
                    if (window.confirm('Delete this photo? This also removes it from cloud storage.')) remove.mutate(p.id);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="uploader"
        onSubmit={(e) => {
          e.preventDefault();
          if (file && !altErr) upload.mutate();
        }}
      >
        <label className={`dropzone ${file ? 'has-file' : ''}`}>
          <ImagePlus aria-hidden="true" />
          <span>{file ? file.name : 'Choose a photo'}</span>
          <small>JPEG, PNG or WebP, up to 5 MB</small>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        <div className="field">
          <label className="field__label" htmlFor="alt">
            Alt text <span className="req">(required)</span>
          </label>
          <input
            id="alt"
            className="input"
            value={alt}
            maxLength={200}
            placeholder="e.g. Granite statue of Sekhmet seated on a throne"
            aria-invalid={altErr ? true : undefined}
            aria-describedby={altErr ? 'alt-err' : undefined}
            onChange={(e) => setAlt(e.target.value)}
          />
          {altErr ? (
            <p id="alt-err" className="field__error">
              {altErr}
            </p>
          ) : null}
        </div>
        {err ? (
          <p className="field__error" role="alert">
            {err}
          </p>
        ) : null}
        <button type="submit" className="btn" disabled={!file || !!altErr || upload.isPending}>
          <Upload aria-hidden="true" /> {upload.isPending ? 'Uploading…' : 'Upload photo'}
        </button>
      </form>
    </div>
  );
}

type AnswersForm = z.infer<typeof answersListSchema>;

function Answers({ a }: { a: ArtifactDetail }) {
  const qc = useQueryClient();
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const { control, register, handleSubmit, reset, formState } = useForm<AnswersForm>({
    resolver: zodResolver(answersListSchema),
    mode: 'onChange',
    defaultValues: { answers: a.answers.length ? a.answers.map(({ text, lang }) => ({ text, lang })) : [{ text: '', lang: 'EN' }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'answers' });
  useEffect(() => {
    reset({ answers: a.answers.length ? a.answers.map(({ text, lang }) => ({ text, lang })) : [{ text: '', lang: 'EN' }] });
  }, [a.answers, reset]);

  const save = handleSubmit(async (v) => {
    setSaveErr(null);
    try {
      await api(`/staff/artifacts/${a.id}/answers`, { method: 'PUT', body: v });
      qc.invalidateQueries({ queryKey: ['staff', 'artifact', a.id] });
      qc.invalidateQueries({ queryKey: ['staff', a.museumId, 'artifacts'] });
      toast({ title: 'Accepted answers saved', tone: 'ok' });
    } catch (e) {
      setSaveErr(e instanceof ApiError && e.status === 409 ? 'Two of these answers mean the same thing once spelling is normalised. Remove one.' : errorMessage(e));
    }
  });

  const [probe, setProbe] = useState('');
  const [probeResult, setProbeResult] = useState<string | null>(null);
  const test = useMutation({
    mutationFn: () => api<{ result: 'CORRECT' | 'CLOSE' | 'WRONG' }>(`/staff/artifacts/${a.id}/answers/test`, { method: 'POST', body: { answer: probe } }),
    onSuccess: (r) => setProbeResult(r.result),
    onError: (e) => setProbeResult(errorMessage(e)),
  });

  return (
    <div className="answers">
      <form onSubmit={save} noValidate>
        <p className="muted" style={{ marginBottom: 'var(--s-4)' }}>
          Names that count as correct for this artifact. Matching ignores case, punctuation, Arabic diacritics and words like “king” or “statue”.
          These never reach visitors’ browsers.
        </p>
        {saveErr ? <div className="notice notice--bad" role="alert" style={{ marginBottom: 'var(--s-4)' }}>{saveErr}</div> : null}
        <ul className="answer-list">
          {fields.map((f, i) => {
            const e = formState.errors.answers?.[i]?.text?.message;
            return (
              <li key={f.id}>
                <label className="sr-only" htmlFor={`ans-${i}`}>
                  Accepted answer {i + 1}
                </label>
                <input
                  id={`ans-${i}`}
                  className="input"
                  dir="auto"
                  aria-invalid={e ? true : undefined}
                  aria-describedby={e ? `ans-${i}-err` : undefined}
                  {...register(`answers.${i}.text`)}
                />
                <label className="sr-only" htmlFor={`lang-${i}`}>
                  Language of answer {i + 1}
                </label>
                <select id={`lang-${i}`} className="select" {...register(`answers.${i}.lang`)}>
                  <option value="EN">English</option>
                  <option value="AR">Arabic</option>
                </select>
                <button type="button" className="icon-btn" aria-label={`Remove answer ${i + 1}`} onClick={() => remove(i)} disabled={fields.length === 1}>
                  <X aria-hidden="true" />
                </button>
                {e ? (
                  <p className="field__error" id={`ans-${i}-err`}>
                    {e}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
        {formState.errors.answers?.root?.message || formState.errors.answers?.message ? (
          <p className="field__error">{formState.errors.answers?.root?.message ?? formState.errors.answers?.message}</p>
        ) : null}
        <div className="form-actions" style={{ marginTop: 'var(--s-4)' }}>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => append({ text: '', lang: 'EN' })} disabled={fields.length >= 20}>
            <Plus aria-hidden="true" /> Add a name
          </button>
          <button type="submit" className="btn btn--sm" disabled={!formState.isValid || formState.isSubmitting || !formState.isDirty}>
            {formState.isSubmitting ? 'Saving…' : 'Save answers'}
          </button>
        </div>
      </form>

      <form
        className="tester"
        onSubmit={(e) => {
          e.preventDefault();
          if (probe.trim()) test.mutate();
        }}
      >
        <label htmlFor="probe" className="field__label">
          <FlaskConical aria-hidden="true" /> Test an answer
        </label>
        <p className="field__hint">Type what a visitor might write. The server checks it with the same rules as the game (saved answers only).</p>
        <div className="tester__row">
          <input
            id="probe"
            className="input"
            dir="auto"
            value={probe}
            maxLength={80}
            onChange={(e) => {
              setProbe(e.target.value);
              setProbeResult(null);
            }}
          />
          <button type="submit" className="btn btn--night" disabled={!probe.trim() || test.isPending}>
            Check
          </button>
        </div>
        <p aria-live="polite" className="tester__out">
          {probeResult === 'CORRECT' ? (
            <span className="tag tag--ok">Correct</span>
          ) : probeResult === 'CLOSE' ? (
            <span className="tag tag--sun">Close, which one?</span>
          ) : probeResult === 'WRONG' ? (
            <span className="tag tag--bad">Wrong</span>
          ) : probeResult ? (
            <span className="field__error">{probeResult}</span>
          ) : null}
        </p>
      </form>
    </div>
  );
}

function Editor({ id, museumId, onClose }: { id: string; museumId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'details' | 'photos' | 'answers' | 'qr'>('details');
  const q = useQuery({ queryKey: ['staff', 'artifact', id], queryFn: () => api<{ artifact: ArtifactDetail }>(`/staff/artifacts/${id}`) });
  const del = useMutation({
    mutationFn: () => api(`/staff/artifacts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['staff', museumId, 'artifacts'] });
      toast({ title: 'Artifact deleted', tone: 'ok' });
      onClose();
    },
    onError: (e) =>
      toast({
        title: 'Could not delete',
        message: e instanceof ApiError && e.status === 409 ? 'It is used in a trail. Remove it from every trail first.' : errorMessage(e),
        tone: 'bad',
      }),
  });
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingBlock lines={6} />;
  const a = q.data.artifact;
  const tabs = [
    ['details', 'Details'],
    ['photos', `Photos (${a.photos.length})`],
    ['answers', `Accepted answers (${a.answers.length})`],
    ['qr', 'QR code'],
  ] as const;
  // arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern)
  const onTabKey = (e: KeyboardEvent) => {
    const i = tabs.findIndex(([k]) => k === tab);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const k = tabs[(next + tabs.length) % tabs.length][0];
    setTab(k);
    document.getElementById(`tab-${k}`)?.focus();
  };
  return (
    <div className="editor">
      <div className="tabs" role="tablist" aria-label="Artifact sections" onKeyDown={onTabKey}>
        {tabs.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={tab === k ? 'artifact-panel' : undefined}
            tabIndex={tab === k ? 0 : -1}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="artifact-panel" aria-labelledby={`tab-${tab}`} className="editor__panel">
        {tab === 'details' ? (
          <ArtifactForm initial={a} museumId={museumId} onSaved={() => undefined} />
        ) : tab === 'photos' ? (
          <Photos a={a} />
        ) : tab === 'answers' ? (
          <Answers a={a} />
        ) : (
          <ArtifactQr id={a.id} name={a.name} onTrail={a.stepCount > 0} />
        )}
      </div>
      <div className="editor__danger">
        <p className="muted">{a.stepCount > 0 ? `Used in ${a.stepCount} trail step${a.stepCount > 1 ? 's' : ''}, so it cannot be deleted.` : 'Not used in any trail.'}</p>
        <button
          type="button"
          className="btn btn--danger btn--sm"
          disabled={a.stepCount > 0 || del.isPending}
          onClick={() => {
            if (window.confirm(`Delete “${a.name}”? Its photos are removed too. This cannot be undone.`)) del.mutate();
          }}
        >
          <Trash2 aria-hidden="true" /> Delete artifact
        </button>
      </div>
    </div>
  );
}

export default function Artifacts() {
  usePageTitle('Artifacts');
  const { museumId = '' } = useParams();
  const [f, setF] = useUrlState({ q: '', zone: '', page: '1', edit: '' });
  const [text, setText] = useState(f.q);
  const [zoneText, setZoneText] = useState(f.zone);
  const q = useDebounced(text);
  const zone = useDebounced(zoneText);
  useEffect(() => {
    if (q !== f.q || zone !== f.zone) setF({ q, zone });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, zone]);
  const [creating, setCreating] = useState(false);
  const page = Math.max(1, Number(f.page) || 1);
  const list = useQuery({
    queryKey: ['staff', museumId, 'artifacts', f.q, f.zone, page],
    queryFn: () => api<Page<ArtifactRow>>(`/staff/museums/${museumId}/artifacts`, { query: { q: f.q, zone: f.zone, page, pageSize: PAGE_SIZE, sort: 'name' } }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <div className="page-headline">
        <div>
          <h1>Artifacts</h1>
          <p>The objects your riddles point to: where they stand, their photos, and the names that count as correct.</p>
        </div>
        <button type="button" className="btn" onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" /> Add artifact
        </button>
      </div>
      <div className="filters" role="search" aria-label="Filter artifacts">
        <div className="field">
          <label className="field__label" htmlFor="aq">
            Name
          </label>
          <input id="aq" type="search" className="input" value={text} placeholder="Search names" onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="az">
            Zone
          </label>
          <input id="az" type="search" className="input" value={zoneText} placeholder="e.g. Grand Staircase" onChange={(e) => setZoneText(e.target.value)} />
        </div>
      </div>
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : !list.data ? (
        <LoadingBlock lines={8} />
      ) : list.data.data.length === 0 ? (
        <EmptyState title={f.q || f.zone ? 'No artifacts match' : 'No artifacts yet'} action={<button type="button" className="btn btn--sm" onClick={() => setCreating(true)}>Add the first one</button>}>
          {f.q || f.zone ? 'Try another name or zone.' : 'Add the objects your trails will use.'}
        </EmptyState>
      ) : (
        <ul className={`art-grid ${list.isPlaceholderData ? 'is-stale' : ''}`}>
          {list.data.data.map((a) => (
            <li key={a.id}>
              <button type="button" className="art-card" onClick={() => setF({ edit: a.id, page: f.page })}>
                <span className="art-card__media" aria-hidden="true">
                  {a.coverUrl ? <img src={img(a.coverUrl, 500)} alt="" loading="lazy" decoding="async" /> : <ImagePlus />}
                </span>
                <span className="art-card__body">
                  <strong>{a.name}</strong>
                  <span>{a.zone}</span>
                  <span className="art-card__tags">
                    <span className={`tag ${a.photoCount ? '' : 'tag--bad'}`}>{a.photoCount} photos</span>
                    <span className={`tag ${a.answerCount ? '' : 'tag--bad'}`}>{a.answerCount} answers</span>
                    {a.stepCount ? <span className="tag tag--sun">In {a.stepCount} trail{a.stepCount > 1 ? 's' : ''}</span> : null}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.data ? (
        <Pagination page={page} totalPages={list.data.meta.totalPages} total={list.data.meta.total} pageSize={PAGE_SIZE} onPage={(p) => setF({ page: String(p) })} label="Artifact pages" />
      ) : null}

      <Modal open={creating} title="Add an artifact" onClose={() => setCreating(false)} wide>
        <ArtifactForm
          museumId={museumId}
          onSaved={(id) => {
            setCreating(false);
            setF({ edit: id, page: f.page });
          }}
        />
      </Modal>
      <Modal open={!!f.edit} title="Edit artifact" onClose={() => setF({ edit: '', page: f.page })} wide>
        {f.edit ? <Editor id={f.edit} museumId={museumId} onClose={() => setF({ edit: '', page: f.page })} /> : null}
      </Modal>
    </>
  );
}
