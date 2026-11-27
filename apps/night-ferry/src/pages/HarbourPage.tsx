import { useCallback } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Badge, Callout, DataState, PageHeader, Section, Stat, StatStrip, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { loadFerryState } from '../domain/ferry';
import type { Schema } from '../model';

export function HarbourPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadFerryState(store), [store]);
  const asyncState = useAsync(load, [load]);
  usePolling(asyncState.reload, 5000);

  return (
    <AppShell>
      <PageHeader title="Harbour master" meta="Watch gaps, adrift escalations & rota" />
      <DataState state={asyncState} isEmpty={(s) => s.watches.length === 0}>
        {(s) => {
          const adrift = s.derivedItems.filter((d) => d.ackState === 'adrift');
          const stale = s.derivedItems.filter((d) => d.isStale);
          return (
            <div className="space-y-8">
              <StatStrip>
                <Stat label="Watches" value={String(s.watches.length)} />
                <Stat label="Unwatched gaps" value={String(s.gaps.filter((g) => g.kind === 'gap').length)} />
                <Stat label="Adrift items" value={String(adrift.length)} />
                <Stat label="Stale cargo" value={String(stale.length)} />
              </StatStrip>

              <Section title="Gap & handover window checks">
                {s.gaps.length === 0 ? (
                  <Callout tone="ok" title="Continuous watch coverage">
                    Every watch overlaps cleanly by at least 15 minutes.
                  </Callout>
                ) : (
                  <div className="space-y-3">
                    {s.gaps.map((g, i) => (
                      <Callout key={i} tone={g.kind === 'gap' ? 'bad' : 'warn'} title={g.kind === 'gap' ? 'Unwatched gap' : 'Rushed handover'}>
                        {g.message}
                      </Callout>
                    ))}
                  </div>
                )}
              </Section>

              <Section title="Watch schedule">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Crew</Th>
                        <Th>Starts (UTC)</Th>
                        <Th>Ends (UTC)</Th>
                        <Th>Status</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {s.watches.map((w) => {
                        const signed = s.signs.some((sg) => sg.watchId === w.id);
                        return (
                          <Tr key={w.id}>
                            <Td className="font-medium">{w.crewName}</Td>
                            <Td className="font-mono text-xs">{w.startsAt.slice(0, 16).replace('T', ' ')}</Td>
                            <Td className="font-mono text-xs">{w.endsAt.slice(0, 16).replace('T', ' ')}</Td>
                            <Td>
                              <Badge tone={signed ? 'ok' : 'info'}>{signed ? 'Signed' : 'Active / Scheduled'}</Badge>
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </div>
          );
        }}
      </DataState>
    </AppShell>
  );
}
