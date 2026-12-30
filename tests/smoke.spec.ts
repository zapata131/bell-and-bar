import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

test.describe('Bell & Bar smoke tests', () => {
  test('logs a strength set, shows form illustration, finishes session, and persists in IndexedDB', async ({
    page,
  }) => {
    await page.goto('/');

    // Open Barbell Squat
    await page.getByRole('button', { name: /Barbell Squat/i }).click();

    // Verify decoupled static JPEG illustration loads cleanly
    await page.getByRole('button', { name: 'Show illustration' }).click();
    const img = page.locator('.ill img');
    await expect(img).toBeVisible();
    await expect(img).toHaveJSProperty('complete', true);
    const naturalWidth = await img.evaluate(el => (el as HTMLImageElement).naturalWidth);
    expect(naturalWidth).toBeGreaterThan(0);

    // Complete set 1 -> starts rest timer
    await page.getByRole('button', { name: 'Complete set 1' }).click();
    await expect(page.locator('#rest')).toHaveClass(/show/);

    // Finish & log workout
    await page.getByRole('button', { name: /Finish & log workout/i }).click();
    await expect(page.locator('#toast')).toContainText('Logged');

    // Verify in History
    await page.locator('#n-history').click();
    await expect(page.locator('#app').getByRole('button', { name: /Barbell Squat/i })).toBeVisible();

    // Reload page and confirm persistence via IndexedDB
    await page.reload();
    await page.locator('#n-history').click();
    await expect(page.locator('#app').getByRole('button', { name: /Barbell Squat/i })).toBeVisible();

    // Confirm Data tab reports IndexedDB storage
    await page.locator('#n-data').click();
    await expect(page.getByText(/IndexedDB/i)).toBeVisible();
  });

  test('logs an AMRAP session', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Kettlebell (AMRAP)' }).click();
    await page.locator('.round').click();
    await page.locator('.round').click();
    await expect(page.locator('.round .big')).toHaveText('2');

    await page.getByRole('button', { name: /Finish & log AMRAP/i }).click();
    await expect(page.locator('#toast')).toContainText('Logged');

    await page.locator('#n-history').click();
    await expect(page.getByText('20-MIN Lower Body')).toBeVisible();
    await expect(page.getByText(/2 rds/)).toBeVisible();
  });

  test('exports and imports JSON backup', async ({ page }, testInfo) => {
    await page.goto('/');

    // Log a quick set so history is non-empty
    await page.getByRole('button', { name: /Barbell Squat/i }).click();
    await page.getByRole('button', { name: 'Complete set 1' }).click();
    await page.getByRole('button', { name: /Finish & log workout/i }).click();

    // Export JSON
    await page.locator('#n-data').click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export JSON' }).click();
    const download = await downloadPromise;
    const backupPath = path.join(testInfo.outputDir, download.suggestedFilename());
    await download.saveAs(backupPath);

    const exported = JSON.parse(await fs.readFile(backupPath, 'utf8'));
    expect(exported.history).toHaveLength(1);
    expect(exported.history[0].entries[0].name).toBe('Barbell Squat');

    // Erase all data
    page.once('dialog', d => d.accept());
    await page.getByRole('button', { name: 'Erase all data' }).click();
    await page.locator('#n-history').click();
    await expect(page.getByText(/Nothing logged yet/i)).toBeVisible();

    // Import JSON backup
    await page.locator('#n-data').click();
    page.once('dialog', d => d.accept());
    await page.locator('#file').setInputFiles(backupPath);
    await expect(page.locator('#toast')).toContainText('Imported');

    // Verify restored history
    await page.locator('#n-history').click();
    await expect(page.locator('#app').getByRole('button', { name: /Barbell Squat/i })).toBeVisible();
  });

  test('automatically migrates legacy localStorage bellbar.v1 data into IndexedDB', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const legacyState = {
        v: 1,
        settings: { sound: true, vibrate: true },
        sel: {},
        sessions: {},
        lauraV3: true,
        modes: [
          {
            id: 'legacy-mode',
            name: 'Legacy Strength',
            type: 'strength',
            days: [
              {
                id: 'legacy-day',
                name: 'Day 1',
                exercises: [
                  {
                    id: 'legacy-ex',
                    name: 'Migrated Deadlift',
                    sets: 3,
                    reps: '5',
                    weight: 140,
                    unit: 'kg',
                    rest: 180,
                    note: '',
                    seed: null,
                  },
                ],
              },
            ],
          },
        ],
        history: [
          {
            id: 'legacy-hist-1',
            ts: Date.now() - 86_400_000,
            type: 'strength',
            modeId: 'legacy-mode',
            modeName: 'Legacy Strength',
            dayId: 'legacy-day',
            dayName: 'Day 1',
            entries: [
              {
                name: 'Migrated Deadlift',
                unit: 'kg',
                note: '',
                sets: [{ w: 140, r: 5 }],
              },
            ],
          },
        ],
      };
      localStorage.setItem('bellbar.v1', JSON.stringify(legacyState));
    });

    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Legacy Strength' })).toBeVisible();
    await page.locator('#n-history').click();
    await expect(page.getByText('Migrated Deadlift')).toBeVisible();
  });

  test('edits a logged workout in History and persists the updated weight', async ({ page }) => {
    await page.goto('/');

    // Log Barbell Squat with weight 0 (simulating forgetting to enter weight)
    await page.getByRole('button', { name: /Barbell Squat/i }).click();
    const weightInput = page.locator('input[data-in="set"][data-i="0"][data-f="w"]');
    await weightInput.fill('0');
    await page.getByRole('button', { name: 'Complete set 1' }).click();
    await page.getByRole('button', { name: /Finish & log workout/i }).click();

    // Open History -> Log -> expand entry -> Edit entry
    await page.locator('#n-history').click();
    await page.getByRole('button', { name: 'Log' }).click();
    await page.locator('.logh').first().click();
    await page.getByRole('button', { name: 'Edit entry' }).click();

    // Update weight to 100 and add a second set
    const editWeight = page.getByLabel('Barbell Squat set 1 weight');
    await editWeight.fill('100');
    await page.getByRole('button', { name: '+ Set' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.locator('#toast')).toContainText('Saved');

    // Verify updated sets appear in Log
    await expect(page.locator('.logb')).toContainText('100×6 100×6 kg');

    // Reload and verify updated weight persists in Progression
    await page.reload();
    await page.locator('#n-history').click();
    await expect(page.locator('#app').getByRole('button', { name: /Barbell Squat/i })).toContainText(
      '100×6 kg',
    );
  });
});
