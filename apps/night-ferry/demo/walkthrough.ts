import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Night Ferry',
  scenes: [
    {
      id: 'step-1',
      say: ['Skeleton holiday crews often hand over shifts with a single hurried chat message.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await page.getByTestId('cable-ferry').waitFor();
      },
    },
    {
      id: 'step-2',
      say: ['Night Ferry turns shift handover into a cable ferry crossing a frozen river between two watch huts.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-3',
      say: ['Each open issue rides on deck as a stencilled crate sized by severity with chalk tally marks for hops.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Hops & age' }));
      },
    },
    {
      id: 'step-4',
      say: ['Switching to the acknowledgement lens separates landed cargo on the east dock from adrift crates.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Acknowledgement' }));
      },
    },
    {
      id: 'step-5',
      say: ['The Today panel escalates any item unacknowledged past thirty minutes and flags stale cargo carried three times.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('button', { name: /adrift crate/i }));
      },
    },
    {
      id: 'step-6',
      say: ['Clicking an item focuses its crate and opens the SBAR summary right over the river.'],
      run: async (h) => {
        const page = h.page;
        await page.getByTestId('crate-inspector').waitFor();
      },
    },
    {
      id: 'step-7',
      say: ['View-as switches between outgoing crew, incoming crew, and the duty manager.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radio', { name: 'Incoming' }));
      },
    },
    {
      id: 'step-8',
      say: ['The accessible table view lists the exact same cargo and acknowledgement state as the ferry.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radio', { name: 'Table' }));
        await page.getByTestId('handover-table-view').waitFor();
      },
    },
    {
      id: 'step-9',
      say: ['In the Manifest, outgoing crew write SBAR items with a live completeness check before signing.'],
      run: async (h) => {
        await h.goto('/manifest');
      },
    },
    {
      id: 'step-10',
      say: ['At the Landing, incoming crew accept, resolve, or return each crate one at a time by keyboard.'],
      run: async (h) => {
        await h.goto('/landing');
      },
    },
    {
      id: 'step-11',
      say: ['Harbour master highlights the forty-minute unwatched gap between later watches before anyone misses a page.'],
      run: async (h) => {
        await h.goto('/harbour');
      },
    },
    {
      id: 'step-12',
      say: ['Night book formats the active handover as a clean printable sheet.'],
      run: async (h) => {
        await h.goto('/book');
      },
    },
    {
      id: 'step-13',
      say: ['Structured shift handovers with zero dropped cargo, built on Microsoft Fabric Apps.'],
      run: async (h) => {
      },
    },
  ],
};
