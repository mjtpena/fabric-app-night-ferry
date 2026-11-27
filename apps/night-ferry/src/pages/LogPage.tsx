import { useCallback } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Badge, DataState, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { loadFerryState } from '../domain/ferry';
import type { Schema } from '../model';

export function LogPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadFerryState(store), [store]);
  const asyncState = useAsync(load, [load]);
  usePolling(asyncState.reload, 5000);

  return (
    <AppShell>
      <PageHeader title="Ferry log" meta="Handover history by watch" />
      <DataState state={asyncState} isEmpty={(s) => s.watches.length === 0}>
        {(s) => (
          <div className="space-y-8">
            {s.watches.map((w) => {
              const items = s.derivedItems.filter((d) => d.item.watchId === w.id);
              const signs = s.signs.filter((x) => x.watchId === w.id);
              return (
                <Section key={w.id} title={`${w.crewName} · ${w.startsAt.slice(0, 16).replace('T', ' ')} UTC`}>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {signs.map((sg) => (
                      <Badge key={sg.id} tone="ok">{sg.kind}</Badge>
                    ))}
                    {signs.length === 0 && <Badge tone="warn">Open watch</Badge>}
                  </div>
                  {items.length > 0 && (
                    <TableWrap>
                      <Table>
                        <thead>
                          <Tr>
                            <Th>System</Th>
                            <Th>Title</Th>
                            <Th>Severity</Th>
                            <Th numeric>Hops</Th>
                            <Th>State</Th>
                          </Tr>
                        </thead>
                        <tbody>
                          {items.map((d) => (
                            <Tr key={d.item.id}>
                              <Td className="font-mono text-xs">{d.item.system}</Td>
                              <Td>{d.item.title}</Td>
                              <Td className="capitalize">{d.displaySeverity}</Td>
                              <Td numeric>{d.item.hops}</Td>
                              <Td className="capitalize">{d.ackState}</Td>
                            </Tr>
                          ))}
                        </tbody>
                      </Table>
                    </TableWrap>
                  )}
                </Section>
              );
            })}
          </div>
        )}
      </DataState>
    </AppShell>
  );
}
