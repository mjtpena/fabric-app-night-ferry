import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Schema } from './model';

function addMinutes(base: Date, minutes: number): string {
  return new Date(base.getTime() + minutes * 60_000).toISOString();
}

/**
 * Deterministic Night Ferry seed around ctx.now:
 * - 3 watches around ctx.now (one acknowledged, one handing over now, one upcoming) + a 4th watch creating a 40-min unwatched gap
 * - 11 items across 5 systems
 * - 2 items with hops >= 3 (stale cargo)
 * - 1 adrift item (unacknowledged > 30m after incoming watch start)
 */
export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const manager = ctx.people[0];
  const now = ctx.now;

  // Watch 1: Previous watch (acknowledged)
  const w1 = await store.repo('Watch').create({
    team: 'Night Ops',
    managerSub: manager.sub,
    startsAt: addMinutes(now, -520),
    endsAt: addMinutes(now, -40),
    crewSub: 'demo-crew-prev',
    crewName: 'Anika Lind',
  });

  // Watch 2: Outgoing watch handing over now (overlaps 20 min with w1, started 60m ago -> incoming started 40m ago so 1 item is adrift at 40m > 30m!)
  const w2 = await store.repo('Watch').create({
    team: 'Night Ops',
    managerSub: manager.sub,
    startsAt: addMinutes(now, -60),
    endsAt: addMinutes(now, 420),
    crewSub: 'demo-crew-out',
    crewName: 'Henrik Solberg',
  });

  // Watch 3: Incoming watch (started 40m ago for active handover demo, or upcoming)
  const w3 = await store.repo('Watch').create({
    team: 'Night Ops',
    managerSub: manager.sub,
    startsAt: addMinutes(now, -40),
    endsAt: addMinutes(now, 440),
    crewSub: 'demo-crew-in',
    crewName: 'Samira Khoury',
  });

  // Watch 4: Later watch with an unwatched 40-minute gap after Watch 3
  await store.repo('Watch').create({
    team: 'Night Ops',
    managerSub: manager.sub,
    startsAt: addMinutes(now, 480),
    endsAt: addMinutes(now, 960),
    crewSub: 'demo-crew-prev',
    crewName: 'Anika Lind',
  });

  // Sign Watch 1 as handed-over + acknowledged
  await store.repo('Sign').create({
    watchId: w1.id,
    crewSub: w1.crewSub,
    kind: 'handed-over',
    at: addMinutes(now, -55),
  });
  await store.repo('Sign').create({
    watchId: w1.id,
    crewSub: w2.crewSub,
    kind: 'acknowledged',
    at: addMinutes(now, -45),
  });

  const itemRepo = store.repo('Item');
  const receiptRepo = store.repo('Receipt');

  // 3 past acknowledged items on Watch 1
  const pastItems = [
    {
      system: 'Batch-ETL',
      title: 'Nightly lakehouse compaction completed on retry',
      severity: 'low' as const,
      hops: 1,
    },
    {
      system: 'Auth-Edge',
      title: 'Token signing key rotation verified across EU-West',
      severity: 'medium' as const,
      hops: 1,
    },
    {
      system: 'Billing-Sync',
      title: 'Invoice ledger checksum reconciled after delay',
      severity: 'low' as const,
      hops: 2,
    },
  ];
  for (const p of pastItems) {
    const it = await itemRepo.create({
      watchId: w1.id,
      raisedBy: w1.crewSub,
      originItemId: null,
      system: p.system,
      title: p.title,
      situation: 'Completed during previous watch.',
      background: 'Routine winter batch maintenance.',
      assessment: 'Stable and verified.',
      recommendation: 'Monitor next scheduled run.',
      severity: p.severity,
      dueBy: addMinutes(now, 120),
      hops: p.hops,
      raisedAt: addMinutes(now, -180),
    });
    await receiptRepo.create({
      itemId: it.id,
      watchId: w1.id,
      crewSub: w2.crewSub,
      kind: 'accept',
      note: 'Verified clean.',
      at: addMinutes(now, -48),
    });
  }

  // 8 active items on Watch 2 (handing over to Watch 3) across 5 systems
  // Includes: 2 items with hops >= 3 (stale cargo), 1 adrift (unacknowledged 40m > 30m), several accepted, 1 returned
  const activeSpecs = [
    {
      system: 'Batch-ETL',
      title: 'Holiday order partition load stalled at 68%',
      situation: 'Partition 12-24 stopped advancing 35 minutes ago.',
      background: 'Upstream SFTP feed arrived 22m late after peak checkout.',
      assessment: 'Worker-03 memory pressure causing silent retry loop.',
      recommendation: 'Drain worker-03 and trigger manual resume before 03:00 UTC.',
      severity: 'high' as const,
      hops: 3, // Stale cargo -> raised to critical!
      ack: 'none' as const, // Adrift (40m since w3 start)
    },
    {
      system: 'Payments-GW',
      title: 'Settlement webhook latency spiking above 4.2s',
      situation: 'P95 webhook response climbed from 400ms to 4.2s.',
      background: 'Acquirer batch window overlaps with gift-card clearing.',
      assessment: 'Queue depth growing steadily; no dropped payments yet.',
      recommendation: 'Scale webhook consumer pool to 6 pods if depth exceeds 500.',
      severity: 'medium' as const,
      hops: 4, // Stale cargo -> raised to high!
      ack: 'accept' as const,
    },
    {
      system: 'Auth-Edge',
      title: 'SSO fallback cache nearing 85% capacity',
      situation: 'Redis edge node eu-north-2 at 85% memory.',
      background: 'Holiday shift-change login burst.',
      assessment: 'Eviction policy LRU will hold until morning.',
      recommendation: 'Run cache trim script at 04:00 UTC.',
      severity: 'medium' as const,
      hops: 1,
      ack: 'accept' as const,
    },
    {
      system: 'Telemetry-Ingest',
      title: 'Cold-storage shipper lagging 14 minutes behind',
      situation: 'Eventhouse ingest watermark 14m behind real time.',
      background: 'Increased IoT beacon volume from depot sensors.',
      assessment: 'Catching up at 1.4x speed; no data loss.',
      recommendation: 'Confirm watermark under 2m by 02:30 UTC.',
      severity: 'low' as const,
      hops: 2,
      ack: 'accept' as const,
    },
    {
      system: 'Billing-Sync',
      title: 'Tax-rate table snapshot awaiting checksum sign-off',
      situation: 'Staging snapshot ready for production flip.',
      background: 'Year-end regional VAT adjustments.',
      assessment: 'Dry-run passed 100% of test invoices.',
      recommendation: 'Approve flip in Billing console after 01:00 UTC.',
      severity: 'high' as const,
      hops: 1,
      ack: 'return' as const,
    },
    {
      system: 'Batch-ETL',
      title: 'Archive parquet compaction queued behind orders',
      situation: 'Low-priority compaction job waiting for slot.',
      background: 'Deprioritized to give headroom to order partition.',
      assessment: 'Safe to defer up to 6 hours.',
      recommendation: 'Release hold once order partition finishes.',
      severity: 'low' as const,
      hops: 1,
      ack: 'resolve' as const,
    },
    {
      system: 'Payments-GW',
      title: 'Card-vault HSM heartbeat jitter on secondary',
      situation: 'Secondary HSM logged 3 brief timeouts.',
      background: 'Primary HSM unaffected; failover not triggered.',
      assessment: 'Likely ISP maintenance on backup circuit.',
      recommendation: 'Check carrier ticket #4419 at 05:00 UTC.',
      severity: 'medium' as const,
      hops: 2,
      ack: 'accept' as const,
    },
    {
      system: 'Telemetry-Ingest',
      title: 'Alert-router dead-letter queue has 4 test payloads',
      situation: 'Four synthetic probe messages in DLQ.',
      background: 'Left over from evening failover drill.',
      assessment: 'Non-production traffic; zero customer impact.',
      recommendation: 'Purge synthetic DLQ entries during quiet window.',
      severity: 'low' as const,
      hops: 1,
      ack: 'accept' as const,
    },
  ];

  for (const spec of activeSpecs) {
    const it = await itemRepo.create({
      watchId: w2.id,
      raisedBy: w2.crewSub,
      originItemId: null,
      system: spec.system,
      title: spec.title,
      situation: spec.situation,
      background: spec.background,
      assessment: spec.assessment,
      recommendation: spec.recommendation,
      severity: spec.severity,
      dueBy: addMinutes(now, 180),
      hops: spec.hops,
      raisedAt: addMinutes(now, -50),
    });

    if (spec.ack !== 'none') {
      await receiptRepo.create({
        itemId: it.id,
        watchId: w2.id,
        crewSub: w3.crewSub,
        kind: spec.ack,
        note: spec.ack === 'return' ? 'Please attach staging checksum hash before flip.' : null,
        at: addMinutes(now, -25),
      });
    }
  }
}
