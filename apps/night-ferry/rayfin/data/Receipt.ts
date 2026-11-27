import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ReceiptKind = 'accept' | 'return' | 'resolve';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.crewSub) })
export class Receipt {
  @uuid() id!: string;
  @uuid() itemId!: string;
  @uuid() watchId!: string;
  @text({ max: 100 }) crewSub!: string;
  @set('accept', 'return', 'resolve') kind!: ReceiptKind;
  @text({ max: 200, optional: true }) note?: string;
  @date() at!: Date;
}
