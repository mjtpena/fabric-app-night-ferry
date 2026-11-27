import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { ACK_MIN, GAP_TOLERANCE_MIN, HANDOVER_WINDOW_MIN, STALE_HOPS } from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <PageHeader title="About Night Ferry" meta="Structured SBAR shift handover" />
      <div className="space-y-8 max-w-3xl">
        <Section title="What it solves">
          <p className="text-sm text-muted leading-relaxed">
            Night Ferry replaces casual chat handovers on skeleton holiday crews with structured SBAR
            manifests, explicit per-item acknowledgement by the incoming watch, automatic aging of
            carried items, and watch-gap detection.
          </p>
        </Section>

        <Section title="Rules and thresholds">
          <TableWrap>
            <Table>
              <thead>
                <Tr>
                  <Th>Rule</Th>
                  <Th>Threshold</Th>
                </Tr>
              </thead>
              <tbody>
                <Tr>
                  <Td>Acknowledgement window</Td>
                  <Td className="font-mono text-xs">{ACK_MIN} minutes after incoming watch start (then adrift)</Td>
                </Tr>
                <Tr>
                  <Td>Stale cargo threshold</Td>
                  <Td className="font-mono text-xs">{STALE_HOPS} hops (raises displayed severity one level)</Td>
                </Tr>
                <Tr>
                  <Td>Watch gap tolerance</Td>
                  <Td className="font-mono text-xs">{GAP_TOLERANCE_MIN} minutes (any uncovered span is flagged)</Td>
                </Tr>
                <Tr>
                  <Td>Minimum handover overlap</Td>
                  <Td className="font-mono text-xs">{HANDOVER_WINDOW_MIN} minutes (shorter is flagged as rushed)</Td>
                </Tr>
              </tbody>
            </Table>
          </TableWrap>
        </Section>

        <Callout tone="info" title="Process support notice">
          Night Ferry supports structured shift handovers based on SBAR communication principles;
          it is not clinical, safety-critical, or regulatory compliance advice.
        </Callout>
      </div>
    </AppShell>
  );
}
