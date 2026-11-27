import { date, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ItemSeverity = 'low' | 'medium' | 'high' | 'critical';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.raisedBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.raisedBy),
  exclude: ['raisedBy', 'raisedAt', 'watchId'],
})
export class Item {
  @uuid() id!: string;
  @uuid() watchId!: string;
  @text({ max: 100 }) raisedBy!: string;
  @uuid({ optional: true }) originItemId?: string;
  @text({ min: 1, max: 40 }) system!: string;
  @text({ min: 5, max: 100 }) title!: string;
  @text({ max: 300 }) situation!: string;
  @text({ max: 300 }) background!: string;
  @text({ max: 300 }) assessment!: string;
  @text({ max: 300 }) recommendation!: string;
  @set('low', 'medium', 'high', 'critical') severity!: ItemSeverity;
  @date({ optional: true }) dueBy?: Date;
  @int() hops!: number;
  @date() raisedAt!: Date;
}
