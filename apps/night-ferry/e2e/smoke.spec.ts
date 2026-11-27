import { expect, test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const MANAGER = 'Nora Halvorsen';
const INCOMING = 'Samira Khoury';

test.describe('Night Ferry', () => {
  test('renders ferry, switches lenses, focuses adrift Today item (AC2), and matches Table (AC5)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await openApp(page, '/', MANAGER);
    await expect(page.getByTestId('cable-ferry')).toBeVisible();

    // Switch lens
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Acknowledgement' }).click();

    // AC2: Adrift item appears in Today for duty manager
    const phone = (page.viewportSize()?.width ?? 1280) < 768;
    if (phone) {
      await page.getByRole('button', { name: /^Today/ }).click();
    }
    await page.getByRole('button', { name: /adrift crate/i }).click();
    await expect(page.getByTestId('crate-inspector')).toBeVisible();

    // AC5: Ferry and Table show the same items and acknowledgement state
    await page.getByRole('radio', { name: 'Table' }).click();
    await expect(page.getByTestId('handover-table-view')).toBeVisible();
    await expect(page.getByText('Holiday order partition load stalled at 68%')).toBeVisible();

    if (phone) {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow).toBe(false);
    }

    expect(errors).toEqual([]);
  });

  test('incoming crew can accept an item at Landing', async ({ page }) => {
    await openApp(page, '/landing', INCOMING);
    await expect(page.getByText('Holiday order partition load stalled at 68%')).toBeVisible();
    await page.getByRole('button', { name: 'Accept onto dock' }).click();
    await expect(page.getByText('Holiday order partition load stalled at 68%')).not.toBeVisible();
  });

  test('Harbour master reports the 40-minute unwatched gap (AC4)', async ({ page }) => {
    await openApp(page, '/harbour', MANAGER);
    await expect(page.getByText(/40-minute unwatched gap/i)).toBeVisible();
  });
});
