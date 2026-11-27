import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  TextArea,
} from '@x10/shared/ui';

import { SYSTEMS } from '../domain/config';
import { createHandoverItem, loadFerryState, signHandover } from '../domain/ferry';
import { checkHandoverCompleteness, isWatchHandedOver } from '../domain/rules';
import type { ItemSeverity, Schema } from '../model';

export function ManifestPage() {
  const { store, viewer } = useApp<Schema>();
  const load = useCallback(() => loadFerryState(store), [store]);
  const asyncState = useAsync(load, [load]);
  const { data: state, reload } = asyncState;
  usePolling(reload, 5000);

  const [system, setSystem] = useState<string>(SYSTEMS[0]);
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<ItemSeverity>('medium');
  const [dueBy, setDueBy] = useState('');
  const [situation, setSituation] = useState('');
  const [background, setBackground] = useState('');
  const [assessment, setAssessment] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const watchId = state?.activeOutgoing?.id ?? '';
  const watchItems = useMemo(
    () => (state?.items ?? []).filter((i) => i.watchId === watchId),
    [state?.items, watchId],
  );
  const completeness = useMemo(() => checkHandoverCompleteness(watchItems), [watchItems]);
  const handedOver = useMemo(
    () => (state && watchId ? isWatchHandedOver(watchId, state.signs) : false),
    [state, watchId],
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state || !watchId) return;
    setBusy(true);
    setActionError(null);
    try {
      await createHandoverItem(store, state, viewer.sub, {
        watchId,
        system,
        title,
        situation,
        background,
        assessment,
        recommendation,
        severity,
        dueBy: dueBy || null,
      });
      setTitle('');
      setSituation('');
      setBackground('');
      setAssessment('');
      setRecommendation('');
      setDueBy('');
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSign = async () => {
    if (!state || !watchId) return;
    setBusy(true);
    setActionError(null);
    try {
      await signHandover(store, state, viewer.sub, watchId);
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader title="Manifest" meta="SBAR handover & completeness check" />
      <DataState state={asyncState} isEmpty={(s) => !s.activeOutgoing}>
        {(s) => (
          <div className="space-y-8 max-w-4xl">
            {actionError && <InlineError error={actionError} />}

            <Section title={`Outgoing watch · ${s.activeOutgoing?.crewName ?? ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <span>{watchItems.length} items on manifest</span>
                  <Badge tone={handedOver ? 'ok' : completeness.ok ? 'info' : 'warn'}>
                    {handedOver ? 'Handed over' : completeness.ok ? 'Ready to sign' : 'Incomplete'}
                  </Badge>
                </div>
                <Button variant="primary" disabled={busy || handedOver} onClick={handleSign}>
                  {handedOver ? 'Signed & handed over' : 'Sign handover'}
                </Button>
              </div>
              {!completeness.ok && (
                <div className="mt-3" data-testid="completeness-warning">
                  <Callout tone="bad" title="Handover blocked">
                    {completeness.reasons.join(' ')}
                  </Callout>
                </div>
              )}
            </Section>

            <Section title="Add SBAR item">
              <form className="space-y-4" onSubmit={handleAdd}>
                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="System" htmlFor="m-system">
                    <Select id="m-system" value={system} onChange={(e) => setSystem(e.target.value)}>
                      {SYSTEMS.map((sys) => (
                        <option key={sys} value={sys}>{sys}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Severity" htmlFor="m-sev">
                    <Select id="m-sev" value={severity} onChange={(e) => setSeverity(e.target.value as ItemSeverity)}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </Select>
                  </Field>
                  <Field label="Due by" htmlFor="m-due">
                    <Input id="m-due" aria-label="Due by" type="date" value={dueBy} onChange={(e) => setDueBy(e.target.value)} />
                  </Field>
                </div>

                <Field label="Title" htmlFor="m-title" required>
                  <Input id="m-title" aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={5} maxLength={100} />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Situation" htmlFor="m-sit">
                    <TextArea id="m-sit" aria-label="Situation" rows={2} value={situation} onChange={(e) => setSituation(e.target.value)} maxLength={300} />
                  </Field>
                  <Field label="Background" htmlFor="m-bg">
                    <TextArea id="m-bg" aria-label="Background" rows={2} value={background} onChange={(e) => setBackground(e.target.value)} maxLength={300} />
                  </Field>
                  <Field label="Assessment" htmlFor="m-ass">
                    <TextArea id="m-ass" aria-label="Assessment" rows={2} value={assessment} onChange={(e) => setAssessment(e.target.value)} maxLength={300} />
                  </Field>
                  <Field label="Recommendation (named next action)" htmlFor="m-rec">
                    <TextArea id="m-rec" aria-label="Recommendation" rows={2} value={recommendation} onChange={(e) => setRecommendation(e.target.value)} maxLength={300} />
                  </Field>
                </div>

                <Button type="submit" variant="secondary" disabled={busy || handedOver}>
                  Add to manifest
                </Button>
              </form>
            </Section>
          </div>
        )}
      </DataState>
    </AppShell>
  );
}
