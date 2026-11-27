import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  DataState,
  EmptyState,
  Field,
  InlineError,
  Input,
  PageHeader,
  useHotkeys,
} from '@x10/shared/ui';

import { loadFerryState, recordReceipt } from '../domain/ferry';
import type { ReceiptKind, Schema } from '../model';

export function LandingPage() {
  const { store, viewer } = useApp<Schema>();
  const load = useCallback(() => loadFerryState(store), [store]);
  const asyncState = useAsync(load, [load]);
  const { data: state, reload } = asyncState;
  usePolling(reload, 5000);

  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const pendingQueue = useMemo(() => {
    if (!state) return [];
    return state.derivedItems.filter(
      (d) =>
        (!state.activeOutgoing || d.item.watchId === state.activeOutgoing.id) &&
        (d.ackState === 'pending' || d.ackState === 'adrift' || d.ackState === 'returned'),
    );
  }, [state]);

  const current = pendingQueue[0] ?? null;

  const act = useCallback(
    async (kind: ReceiptKind) => {
      if (!state || !current) return;
      setBusy(true);
      setActionError(null);
      try {
        await recordReceipt(store, state, viewer.sub, current.item.id, kind, note);
        setNote('');
        await reload();
      } catch (e) {
        setActionError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [state, current, store, viewer.sub, note, reload],
  );

  useHotkeys({
    a: () => void act('accept'),
    r: () => void act('resolve'),
  });

  return (
    <AppShell>
      <PageHeader title="Landing" meta="Incoming watch acknowledgement (A = accept, R = resolve)" />
      <DataState state={asyncState} isEmpty={(s) => s.watches.length === 0}>
        {() => (
          <div className="space-y-6 max-w-3xl">
            {actionError && <InlineError error={actionError} />}

            {!current ? (
              <EmptyState title="All cargo landed">
                Every item on the active ferry has been accepted or resolved.
              </EmptyState>
            ) : (
              <Card>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="info">{current.item.system}</Badge>
                      <Badge tone={current.displaySeverity === 'critical' ? 'bad' : 'warn'}>
                        {current.displaySeverity}
                      </Badge>
                      <Badge tone={current.ackState === 'adrift' ? 'bad' : 'warn'}>{current.ackState}</Badge>
                      {current.isStale && <Badge tone="warn">{current.item.hops} hops</Badge>}
                    </div>
                    <span className="text-xs text-muted">{pendingQueue.length} remaining</span>
                  </div>

                  <h2 className="text-lg font-semibold text-fg">{current.item.title}</h2>

                  <div className="grid gap-3 text-sm md:grid-cols-2">
                    <div>
                      <div className="text-xs font-semibold uppercase text-muted">Situation</div>
                      <p className="mt-1 text-fg">{current.item.situation}</p>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase text-muted">Background</div>
                      <p className="mt-1 text-fg">{current.item.background}</p>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase text-muted">Assessment</div>
                      <p className="mt-1 text-fg">{current.item.assessment}</p>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase text-muted">Recommendation</div>
                      <p className="mt-1 text-fg">{current.item.recommendation}</p>
                    </div>
                  </div>

                  <Field label="Receipt note (required when returning)" htmlFor="landing-note">
                    <Input
                      id="landing-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Optional note for accept/resolve; required for return"
                      maxLength={200}
                    />
                  </Field>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="primary" disabled={busy} onClick={() => act('accept')}>
                      Accept onto dock
                    </Button>
                    <Button variant="secondary" disabled={busy} onClick={() => act('resolve')}>
                      Mark resolved
                    </Button>
                    <Button variant="ghost" disabled={busy} onClick={() => act('return')}>
                      Return to outgoing
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}
      </DataState>
    </AppShell>
  );
}
