import type { ItemSeverity } from '../model';

export const ACK_MIN = 30;
export const STALE_HOPS = 3;
export const GAP_TOLERANCE_MIN = 0;
export const HANDOVER_WINDOW_MIN = 15;

export const SEVERITY_ORDER: ItemSeverity[] = ['low', 'medium', 'high', 'critical'];

export const SYSTEMS = ['Batch-ETL', 'Auth-Edge', 'Payments-GW', 'Telemetry-Ingest', 'Billing-Sync'] as const;
