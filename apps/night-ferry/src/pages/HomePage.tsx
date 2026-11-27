import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  FloatingPanel,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type TodayItem,
} from '@x10/shared/ui';

import { CableFerry, type FerryLens } from '../components/CableFerry';
import { loadFerryState } from '../domain/ferry';
import type { Schema } from '../model';

const LENSES: Array<{ value: FerryLens; label: string }> = [
  { value: 'severity', label: 'Severity' },
  { value: 'hops', label: 'Hops & age' },
  { value: 'system', label: 'System' },
  { value: 'ack', label: 'Acknowledgement' },
  { value: 'raisedBy', label: 'Raised by' },
];

export function HomePage() {
  const { store, isAdmin } = useApp<Schema>();
  const navigate = useNavigate();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<FerryLens>('severity');
  const [viewAs, setViewAs] = useState<'outgoing' | 'incoming' | 'manager'>(isAdmin ? 'manager' : 'incoming');
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);

  const load = useCallback(() => loadFerryState(store), [store]);
  const asyncState = useAsync(load, [load]);
  const { data: state, reload } = asyncState;
  usePolling(reload, 5000);

  useHotkeys({
    '1': () => setLens('severity'),
    '2': () => setLens('hops'),
    '3': () => setLens('system'),
    '4': () => setLens('ack'),
    '5': () => setLens('raisedBy'),
    v: () => setViewAs((c) => (c === 'manager' ? 'outgoing' : c === 'outgoing' ? 'incoming' : 'manager')),
    Escape: () => setFocusedItemId(null),
  });

  const activeItems = useMemo(() => {
    if (!state) return [];
    return state.derivedItems.filter((d) => !state.activeOutgoing || d.item.watchId === state.activeOutgoing.id);
  }, [state]);

  const focusedItem = useMemo(
    () => (state && focusedItemId ? state.derivedItems.find((d) => d.item.id === focusedItemId) ?? null : null),
    [state, focusedItemId],
  );

  const todayItems: TodayItem[] = useMemo(() => {
    if (!state) return [];
    const list: TodayItem[] = [];

    const adrift = activeItems.filter((d) => d.ackState === 'adrift');
    if (adrift.length > 0) {
      list.push({
        id: adrift[0].item.id,
        title: `${adrift.length} adrift crate${adrift.length === 1 ? '' : 's'} (>30m unacknowledged)`,
        meta: adrift[0].item.title,
        severity: 'bad',
      });
    }

    const stale = activeItems.filter((d) => d.isStale);
    if (stale.length > 0) {
      list.push({
        id: stale[0].item.id,
        title: `${stale.length} stale cargo item${stale.length === 1 ? '' : 's'} (≥3 hops)`,
        meta: `${stale[0].item.system} · raised to ${stale[0].displaySeverity}`,
        severity: 'warn',
      });
    }

    const unacked = activeItems.filter((d) => d.ackState === 'pending' || d.ackState === 'returned');
    if (unacked.length > 0) {
      list.push({
        id: unacked[0].item.id,
        title: `${unacked.length} item${unacked.length === 1 ? '' : 's'} waiting for acknowledgement`,
        meta: unacked[0].item.title,
        severity: 'info',
      });
    }

    if (state.gaps.length > 0) {
      list.push({
        id: activeItems[0]?.item.id ?? 'gap',
        title: `${state.gaps[0].minutes}-minute unwatched gap`,
        meta: state.gaps[0].message,
        severity: 'bad',
      });
    }

    return list.slice(0, 5);
  }, [state, activeItems]);

  const legendItems = useMemo(() => {
    if (lens === 'severity') {
      return [
        { label: 'Critical', color: '#b45309' },
        { label: 'High', color: '#d97706' },
        { label: 'Medium', color: '#0284c7' },
        { label: 'Low', color: '#0d9488' },
      ];
    }
    if (lens === 'hops') {
      return [
        { label: 'Stale cargo (≥3 hops)', color: '#b45309' },
        { label: 'Carried (2 hops)', color: '#0284c7' },
        { label: 'Fresh (1 hop)', color: '#0d9488' },
      ];
    }
    if (lens === 'ack') {
      return [
        { label: 'Adrift (>30m)', color: '#b45309' },
        { label: 'Returned', color: '#7c3aed' },
        { label: 'Pending', color: '#0284c7' },
        { label: 'Landed (accepted)', color: '#0d9488' },
      ];
    }
    return [
      { label: 'Batch-ETL', color: '#0284c7' },
      { label: 'Payments-GW', color: '#d97706' },
      { label: 'Auth-Edge', color: '#7c3aed' },
      { label: 'Telemetry-Ingest', color: '#0d9488' },
    ];
  }, [lens]);

  return (
    <AppShell immersive>
      <DataState state={asyncState} isEmpty={(s) => s.watches.length === 0}>
        {(s) => (
          <StagePage
            label="Cable ferry"
            view={view}
            title="Night Ferry Handover"
            meta={`${activeItems.length} active crates · ${s.gaps.length} watch gap${s.gaps.length === 1 ? '' : 's'}`}
            breadcrumb={
              focusedItem
                ? [
                    { label: 'Ferry', onClick: () => setFocusedItemId(null) },
                    { label: focusedItem.item.system },
                  ]
                : [{ label: 'Ferry' }]
            }
            topRight={
              <ViewToggle
                value={view}
                onChange={setView}
                stageLabel="Ferry"
                listLabel="Table"
                glass={view === 'stage'}
              />
            }
            lenses={<LensBar lenses={LENSES} value={lens} onChange={(v) => setLens(v as FerryLens)} />}
            legend={<Legend title="Crate key" items={legendItems} collapsible />}
            bottomRight={
              <ViewAsSwitch
                options={[
                  { value: 'outgoing', label: 'Outgoing' },
                  { value: 'incoming', label: 'Incoming' },
                  { value: 'manager', label: 'Duty manager' },
                ]}
                value={viewAs}
                onChange={(v) => setViewAs(v as 'outgoing' | 'incoming' | 'manager')}
              />
            }
            side={
              <TodayPanel
                bare
                items={todayItems}
                activeId={focusedItemId}
                onSelect={(item) => setFocusedItemId(item.id)}
              />
            }
            sideCount={todayItems.length}
            stage={
              <div className="relative h-full w-[calc(100%-var(--side-w,0px))]">
                <CableFerry
                  outgoing={s.activeOutgoing}
                  incoming={s.activeIncoming}
                  items={s.derivedItems}
                  gaps={s.gaps}
                  lens={lens}
                  viewAs={viewAs}
                  focusedItemId={focusedItemId}
                  onSelectItem={(id) => setFocusedItemId(id)}
                />

                {focusedItem && (
                  <FloatingPanel
                    className="absolute bottom-20 left-4 z-20 w-[min(380px,calc(100%-2rem))] p-4"
                    data-testid="crate-inspector"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-fg">{focusedItem.item.title}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          <Badge tone="info">{focusedItem.item.system}</Badge>
                          <Badge tone={focusedItem.displaySeverity === 'critical' ? 'bad' : 'warn'}>
                            {focusedItem.displaySeverity}
                          </Badge>
                          <Badge tone={focusedItem.ackState === 'adrift' ? 'bad' : focusedItem.ackState === 'accepted' ? 'ok' : 'info'}>
                            {focusedItem.ackState}
                          </Badge>
                          {focusedItem.isStale && <Badge tone="warn">{focusedItem.item.hops} hops (stale)</Badge>}
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => setFocusedItemId(null)}>
                        Close
                      </Button>
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs text-muted">
                      <div><strong className="text-fg">S:</strong> {focusedItem.item.situation}</div>
                      <div><strong className="text-fg">R:</strong> {focusedItem.item.recommendation}</div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => navigate('/landing')}>
                        Open Landing
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => navigate('/manifest')}>
                        Manifest
                      </Button>
                    </div>
                  </FloatingPanel>
                )}
              </div>
            }
            list={
              <div className="p-4 md:p-6" data-testid="handover-table-view">
                <h2 className="mb-3 text-base font-semibold text-fg">Active handover cargo</h2>
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>System</Th>
                        <Th>Title</Th>
                        <Th>Severity</Th>
                        <Th numeric>Hops</Th>
                        <Th>Ack state</Th>
                        <Th>Next action</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {activeItems.map((d) => (
                        <Tr key={d.item.id} data-testid={`table-item-${d.item.id}`}>
                          <Td className="font-mono text-xs">{d.item.system}</Td>
                          <Td className="font-medium">{d.item.title}</Td>
                          <Td>
                            <span className="inline-flex items-center gap-1.5 capitalize">
                              <span>{d.displaySeverity}</span>
                              {d.isStale && <Badge tone="warn">Stale</Badge>}
                            </span>
                          </Td>
                          <Td numeric>{d.item.hops}</Td>
                          <Td>
                            <Badge
                              tone={
                                d.ackState === 'adrift'
                                  ? 'bad'
                                  : d.ackState === 'accepted' || d.ackState === 'resolved'
                                    ? 'ok'
                                    : 'warn'
                              }
                            >
                              {d.ackState}
                            </Badge>
                          </Td>
                          <Td className="text-xs text-muted">{d.item.recommendation}</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            }
          />
        )}
      </DataState>
    </AppShell>
  );
}
