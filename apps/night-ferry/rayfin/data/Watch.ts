import { date, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.managerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.managerSub),
  exclude: ['managerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.managerSub) })
export class Watch {
  @uuid() id!: string;
  @text({ min: 1, max: 40 }) team!: string;
  @text({ max: 100 }) managerSub!: string;
  @date() startsAt!: Date;
  @date() endsAt!: Date;
  @text({ max: 100 }) crewSub!: string;
  @text({ min: 1, max: 100 }) crewName!: string;
}
