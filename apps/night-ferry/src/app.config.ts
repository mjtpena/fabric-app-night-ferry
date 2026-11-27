/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-manager', name: 'Nora Halvorsen', email: 'nora@example.com', isAdmin: true, role: 'Duty manager' },
  { sub: 'demo-crew-out', name: 'Henrik Solberg', email: 'henrik@example.com', isAdmin: false, role: 'Outgoing crew' },
  { sub: 'demo-crew-in', name: 'Samira Khoury', email: 'samira@example.com', isAdmin: false, role: 'Incoming crew' },
  { sub: 'demo-crew-prev', name: 'Anika Lind', email: 'anika@example.com', isAdmin: false, role: 'Prior watch' },
];

export const config: AppConfig<Schema> = {
  appId: 'night-ferry',
  title: 'Night Ferry',
  tagline: 'Shift Handover',
  accent: 'sea',
  logoPaths: [
    'M3 16h18',
    'M5 16l2-6h10l2 6',
    'M9 10V6h6v4',
    'M2 19c2 1 4 1 6 0s4-1 6 0 4 1 6 0',
    'M12 3v3',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Ferry', end: true },
    { to: '/manifest', label: 'Manifest' },
    { to: '/landing', label: 'Landing' },
    { to: '/log', label: 'Ferry log' },
    { to: '/harbour', label: 'Harbour master' },
    { to: '/book', label: 'Night book' },
    { to: '/about', label: 'About' },
  ],
};
