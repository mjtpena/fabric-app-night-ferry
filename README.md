# Night Ferry

A structured SBAR shift handover app with explicit per-item acknowledgement by the incoming watch, automatic aging of carried items, and gap detection between watches.

![Screenshot](apps/night-ferry/docs/screenshot.png)


## This repository

```text
apps/night-ferry/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

On skeleton holiday crews, handovers often collapse into a single chat message. Half-restored batch jobs are forgotten, nobody explicitly acknowledges ownership, and unwatched gaps between shifts go unnoticed. Night Ferry applies the **SBAR** (Situation, Background, Assessment, Recommendation) handover structure with a 30-minute acknowledgement window, 3-hop stale cargo escalation, and 15-minute minimum watch overlap.

## What it looks like

- **Centrepiece (The Cable Ferry):** A frozen winter river in SVG with lit watch huts on the west (outgoing) and east (incoming) banks and a cable ferry between them. Open items ride as stencilled crates sized by severity with chalk tally marks for hops; accepted crates are lashed and unloaded onto the east dock, adrift crates bob on deck, and unwatched gaps appear as an unlit river stretch.
- **Lenses:** Severity, Hops & age, System, Acknowledgement, and Raised by (keys `1`–`5`), plus `V` to cycle Outgoing / Incoming / Duty manager views.
- **Tools:** Manifest (`/manifest`), Landing (`/landing`), Ferry log (`/log`), Harbour master (`/harbour`), Night book (`/book`), and About (`/about`).
- **Fallbacks:** Pure SVG renderer works everywhere (including `?nowebgl`), respects `prefers-reduced-motion`, and toggles to an accessible Handover Table view.

## Prerequisites

- Microsoft Fabric Apps workload enabled in a workspace on a capacity with Edit permission.
- Node.js 20+.

## Run locally

```bash
# From repo root
npm install

# Demo mode (in-memory store with deterministic seed + persona switcher)
cd apps/night-ferry
npm run dev

# Connected to Fabric
npm run dev:fabric
```

## Deploy

```bash
cd apps/night-ferry
npx rayfin up --workspace-id <your-workspace-id>
```

## Seed

```bash
cd apps/night-ferry
npm run seed:fabric -- --admin-email you@org.com
```

The first persona (`Nora Halvorsen`, Duty manager) is the admin role.

## How it works

### Entities

| Entity | Key fields | Row-level security |
| --- | --- | --- |
| `Watch` | `team`, `managerSub`, `startsAt`, `endsAt`, `crewSub`, `crewName` | Manager owns create/update/delete (`claims.sub.eq(item.managerSub)`) |
| `Item` | `watchId`, `raisedBy`, `originItemId?`, `system`, `title`, `situation`, `background`, `assessment`, `recommendation`, `severity`, `dueBy?`, `hops`, `raisedAt` | Creator owns create/update (`claims.sub.eq(item.raisedBy)`) |
| `Receipt` | `itemId`, `watchId`, `crewSub`, `kind`, `note?`, `at` | Append-only; creator must be `crewSub` |
| `Sign` | `watchId`, `crewSub`, `kind`, `at` | Append-only; creator must be `crewSub` |

### Rules & security

- **Completeness:** Every open item needs all four SBAR fields, a `dueBy`, and a named next action before signing.
- **Acknowledgement window:** Unacknowledged items become *adrift* 30 minutes after the incoming watch starts.
- **Hops & staleness:** Carrying an item to 3+ hops raises its displayed severity one level.
- **Separation:** Incoming crew cannot acknowledge items they raised themselves; returning an item requires a note.

## Known limits

- Post-handover item edit locking and separation-of-duties checks are enforced in `src/domain/ferry.ts` in addition to row-owner RLS policies.
- Supports structured shift handovers; not clinical, safety-critical, or regulatory compliance advice.

## Later

- Automatic carryover creation of unacknowledged items into the next watch with incremented `hops`.
- Pager/webhook escalation notifications when a crate goes adrift.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 8.2 – Night Ferry

**Blurb:** Built for AI at Work, Night Ferry turns skeleton-crew shift handovers into a calm, structured crossing. Every open issue rides across a frozen river as a stencilled SBAR crate sized by severity with chalk tally marks for hops. Incoming crew explicitly accept, resolve, or return each crate onto their dock; unacknowledged items go adrift after thirty minutes, stale cargo escalates automatically, and unwatched gaps between shifts are flagged before a page is missed.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
