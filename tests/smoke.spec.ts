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

    // Finish & log workout -> opens Workout Summary -> Save workout
    await page.getByRole('button', { name: /Finish & log workout/i }).click();
    await expect(page.getByText('Workout Summary')).toBeVisible();
    await page.getByRole('button', { name: 'Save workout' }).click();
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

    await page.getByRole('button', { name: 'Kettlebell M' }).click();
    // +1 kg step on AMRAP weight stepper
    await page.locator('button[data-a="awadj"][data-s="1"]').click();
    await expect(page.getByLabel('Weight')).toHaveValue('1');
    await page.getByLabel('Weight').fill('16');
    await page.locator('.round').click();
    await page.locator('.round').click();
    await expect(page.locator('.round .big')).toHaveText('2');

    await page.getByRole('button', { name: /Finish & log AMRAP/i }).click();
    await expect(page.getByText('Workout Summary')).toBeVisible();
    await page.getByRole('button', { name: 'Save AMRAP' }).click();
    await expect(page.locator('#toast')).toContainText('Logged');

    // Switching to Upper Body remembers the last kettlebell weight (16 kg)
    await page.getByRole('button', { name: '20-MIN Upper Body' }).click();
    await expect(page.getByLabel('Weight')).toHaveValue('16');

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
    await page.getByRole('button', { name: 'Save workout' }).click();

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
    await page.getByRole('button', { name: 'Save workout' }).click();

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

  test('supports configurable bar weight, lbs plate math, one-off exercises, and feel/session note chart', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Configurable bar weight & lbs plate math
    await page.getByRole('button', { name: /Barbell Squat/i }).click();
    await expect(page.locator('.plates')).toContainText('20 kg bar · 25+25 /side');

    // Switch Barbell Squat to lbs and enter 225 -> 45 lb bar + 45+45 /side
    await page.getByRole('button', { name: 'lbs', exact: true }).click();
    const wInput = page.locator('input[data-in="set"][data-i="0"][data-f="w"]');
    await wInput.fill('225');
    await expect(page.locator('.plates')).toContainText('45 lb bar · 45+45 /side');

    // Tap plate readout to cycle to 35 lb bar (225 - 35 = 190 -> 95/side = 45+45+5)
    await page.locator('.plates').click();
    await expect(page.locator('.plates')).toContainText('35 lb bar · 45+45+5 /side');

    // Confirm "How did it feel?" does NOT clutter the active training screen
    await expect(page.getByText(/How did it feel/i)).toHaveCount(0);

    // 2. Add one-off exercise for today only
    await page.getByRole('button', { name: /\+ Add exercise for today/i }).click();
    await page.getByLabel('One-off exercise name').fill('Cable Flyes');
    await page.getByRole('button', { name: 'Complete set 1' }).click();

    // 3. Finish -> opens Workout Summary with gym-themed SVG feel picker & session note
    await page.getByRole('button', { name: /Finish & log workout/i }).click();
    await expect(page.getByText('Workout Summary')).toBeVisible();
    await expect(page.locator('.sum-list')).toContainText('Cable Flyes');
    await expect(page.locator('.feel-btn svg.feel-ico')).toHaveCount(5);

    await page.getByRole('button', { name: 'Peak' }).click();
    await page.getByLabel('Workout note').fill('Great sleep, fast bar speed');
    await page.getByRole('button', { name: 'Save workout' }).click();
    await expect(page.locator('#toast')).toContainText('Logged');

    // Confirm one-off exercise did NOT mutate the Day A program template
    await page.getByRole('button', { name: 'Day A' }).click();
    await expect(page.locator('#app').getByText('Cable Flyes')).toHaveCount(0);

    // Confirm History -> Progression shows Feel chart + gym SVG icon + note + Cable Flyes
    await page.locator('#n-history').click();
    await expect(page.getByText(/How you felt/i)).toBeVisible();
    await expect(page.getByText('Peak')).toBeVisible();
    await expect(page.getByText(/Great sleep, fast bar speed/)).toBeVisible();
    await expect(page.locator('#app').getByRole('button', { name: /Cable Flyes/i })).toBeVisible();

    // Confirm History -> Log shows gym-themed SVG feel badge and session note
    await page.getByRole('button', { name: 'Log' }).click();
    await expect(page.locator('.logh').first().locator('svg.feel-ico')).toBeVisible();
    await page.locator('.logh').first().click();
    await expect(page.locator('.logb')).toContainText('Great sleep, fast bar speed');
  });

  test('supports warm-up sets with smart weight, plate math, no rest timer, and clean working stats', async ({
    page,
  }) => {
    await page.goto('/');

    // Open Barbell Squat (120 kg default) and add a warm-up set (50% = 60 kg)
    await page.getByRole('button', { name: /Barbell Squat/i }).click();
    await page.getByRole('button', { name: '+ Warm-up' }).click();

    // Plate math should immediately reflect the 60 kg warm-up set (20 kg bar + 20 /side)
    await expect(page.locator('.plates')).toContainText('20 kg bar · 20 /side');

    // Complete warm-up set -> should NOT trigger the rest timer, and plate math advances to 120 kg
    await page.getByRole('button', { name: 'Complete warm-up set 1' }).click();
    await expect(page.locator('#rest')).not.toHaveClass(/show/);
    await expect(page.locator('.plates')).toContainText('20 kg bar · 25+25 /side');

    // Complete working set 1 -> SHOULD trigger the rest timer
    await page.getByRole('button', { name: 'Complete set 1' }).click();
    await expect(page.locator('#rest')).toHaveClass(/show/);

    // Finish -> Summary counts 1 working set and labels warm-up with W
    await page.getByRole('button', { name: /Finish & log workout/i }).click();
    await expect(page.locator('.sum-list')).toContainText('W 60×5');
    await expect(page.locator('.sum-list')).toContainText('120×6 kg');
    await page.getByRole('button', { name: 'Save workout' }).click();

    // History -> Log shows "1 sets" (working sets only) and W 60×5 in expanded view
    await page.locator('#n-history').click();
    await page.getByRole('button', { name: 'Log' }).click();
    await expect(page.locator('.logh').first()).toContainText('1 sets');
    await page.locator('.logh').first().click();
    await expect(page.locator('.logb')).toContainText('W 60×5 120×6 kg');
  });

  test('includes Lower Power (A/B), Kettlebell M, and Kettlebell W with female illustrations', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('button', { name: 'Lower Power (A/B)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kettlebell M' })).toBeVisible();
    await page.getByRole('button', { name: 'Kettlebell W' }).click();

    // Lower Body: confirm KB Glute Bridges uses pure female kettlebell bridge illustration
    await page
      .locator('.todo li', { hasText: 'KB Glute Bridges' })
      .getByRole('button', { name: 'Show illustration' })
      .click();
    const lowerImg = page.locator('.ill img');
    await expect(lowerImg).toBeVisible();
    await expect(lowerImg).toHaveAttribute('src', /kb-glute-bridge-f/);

    // Upper Body: switch day and confirm Ballistic Rows female KB variant loads
    await page.getByRole('button', { name: '20-MIN Upper Body' }).click();
    await page
      .locator('.todo li', { hasText: 'Ballistic Rows' })
      .getByRole('button', { name: 'Show illustration' })
      .click();
    const upperImg = page.locator('.ill img');
    await expect(upperImg).toBeVisible();
    await expect(upperImg).toHaveAttribute('src', /ballistic-rows-f/);
  });
});
