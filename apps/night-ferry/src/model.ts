import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export const limits = {
  team: { min: 1, max: 40 },
  crewName: { min: 1, max: 100 },
  system: { min: 1, max: 40 },
  title: { min: 5, max: 100 },
  sbar: { max: 300 },
  receiptNote: { max: 200 },
} as const;

export type ItemSeverity = 'low' | 'medium' | 'high' | 'critical';
export type ReceiptKind = 'accept' | 'return' | 'resolve';
export type SignKind = 'nothing-open' | 'handed-over' | 'acknowledged';

export interface Watch {
  id: string;
  team: string;
  managerSub: string;
  startsAt: string;
  endsAt: string;
  crewSub: string;
  crewName: string;
}

export interface Item {
  id: string;
  watchId: string;
  raisedBy: string;
  originItemId: string | null;
  system: string;
  title: string;
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
  severity: ItemSeverity;
  dueBy: string | null;
  hops: number;
  raisedAt: string;
}

export interface Receipt {
  id: string;
  itemId: string;
  watchId: string;
  crewSub: string;
  kind: ReceiptKind;
  note: string | null;
  at: string;
}

export interface Sign {
  id: string;
  watchId: string;
  crewSub: string;
  kind: SignKind;
  at: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Watch: Watch;
  Item: Item;
  Receipt: Receipt;
  Sign: Sign;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Watch: {
    name: 'Watch',
    fields: {
      id: 'uuid',
      team: 'text',
      managerSub: 'text',
      startsAt: 'date',
      endsAt: 'date',
      crewSub: 'text',
      crewName: 'text',
    },
  },
  Item: {
    name: 'Item',
    fields: {
      id: 'uuid',
      watchId: 'uuid',
      raisedBy: 'text',
      originItemId: 'uuid',
      system: 'text',
      title: 'text',
      situation: 'text',
      background: 'text',
      assessment: 'text',
      recommendation: 'text',
      severity: 'text',
      dueBy: 'date',
      hops: 'int',
      raisedAt: 'date',
    },
  },
  Receipt: {
    name: 'Receipt',
    fields: {
      id: 'uuid',
      itemId: 'uuid',
      watchId: 'uuid',
      crewSub: 'text',
      kind: 'text',
      note: 'text',
      at: 'date',
    },
  },
  Sign: {
    name: 'Sign',
    fields: {
      id: 'uuid',
      watchId: 'uuid',
      crewSub: 'text',
      kind: 'text',
      at: 'date',
    },
  },
};
