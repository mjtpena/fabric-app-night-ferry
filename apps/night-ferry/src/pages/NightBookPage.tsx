import { useCallback } from 'react';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Button, DataState, PageHeader, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { loadFerryState } from '../domain/ferry';
import type { Schema } from '../model';

export function NightBookPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadFerryState(store), [store]);
  const asyncState = useAsync(load, [load]);

  return (
    <AppShell>
      <PageHeader
        title="Night book"
        meta="Printable SBAR handover sheet"
        actions={
          <Button variant="secondary" onClick={() => window.print()}>
            Print sheet
          </Button>
        }
      />
      <DataState state={asyncState} isEmpty={(s) => s.watches.length === 0}>
        {(s) => {
          const active = s.derivedItems.filter((d) => !s.activeOutgoing || d.item.watchId === s.activeOutgoing.id);
          return (
            <div className="space-y-6">
              <div className="text-sm text-muted">
                Outgoing: <strong className="text-fg">{s.activeOutgoing?.crewName}</strong> → Incoming:{' '}
                <strong className="text-fg">{s.activeIncoming?.crewName}</strong>
              </div>
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>System</Th>
                      <Th>Item & SBAR</Th>
                      <Th>Severity</Th>
                      <Th>State</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {active.map((d) => (
                      <Tr key={d.item.id}>
                        <Td className="font-mono text-xs">{d.item.system}</Td>
                        <Td>
                          <div className="font-medium text-fg">{d.item.title}</div>
                          <div className="mt-1 text-xs text-muted">
                            S: {d.item.situation} · R: {d.item.recommendation}
                          </div>
                        </Td>
                        <Td className="capitalize">{d.displaySeverity}</Td>
                        <Td className="capitalize">{d.ackState}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          );
        }}
      </DataState>
    </AppShell>
  );
}
