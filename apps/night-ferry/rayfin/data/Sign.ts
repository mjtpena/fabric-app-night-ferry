import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type SignKind = 'nothing-open' | 'handed-over' | 'acknowledged';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.crewSub) })
export class Sign {
  @uuid() id!: string;
  @uuid() watchId!: string;
  @text({ max: 100 }) crewSub!: string;
  @set('nothing-open', 'handed-over', 'acknowledged') kind!: SignKind;
  @date() at!: Date;
}
