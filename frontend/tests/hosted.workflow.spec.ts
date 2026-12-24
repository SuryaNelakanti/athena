import { expect, test } from '@playwright/test';

const baseURL = process.env.ATHENA_SMOKE_URL;
const password = process.env.ATHENA_PASSWORD;
const chrome = process.env.ATHENA_SMOKE_CHROME;

if (baseURL && new URL(baseURL).hostname !== '127.0.0.1') {
  throw new Error('ATHENA_SMOKE_URL must point to the isolated server on 127.0.0.1.');
}

test.use({
  baseURL,
  httpCredentials: password ? { username: 'athena', password, origin: baseURL } : undefined,
  launchOptions: chrome ? { executablePath: chrome } : undefined,
  trace: 'off',
  video: 'off',
});

test.describe('local hosted workflow', () => {
  test.skip(!baseURL || !password, 'Set ATHENA_SMOKE_URL and ATHENA_PASSWORD for the isolated hosted stack.');

  test('saves a playground, promotes its trace, snapshots and runs an experiment', async ({ page }) => {
    test.setTimeout(90_000);
    const suffix = Date.now();
    const dataset = `Smoke dataset ${suffix}`;
    const playground = `Smoke playground ${suffix}`;
    const experiment = `Smoke experiment ${suffix}`;
    const prompt = 'Check the refund eligibility.';
    const expected = 'Mock response to: Check the refund eligibility.';

    await page.goto('/datasets');
    await page.getByRole('button', { name: 'New Dataset' }).click();
    await page.getByPlaceholder('e.g. Production Gold Set').fill(dataset);
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page.getByText(dataset, { exact: true })).toBeVisible();

    await page.goto('/labs');
    await expect(page.getByRole('heading', { name: 'Playgrounds' })).toBeVisible();
    const variant = page.locator('select').filter({ has: page.locator('option[value="mock-model-v1"]') }).first();
    await expect(variant.locator('option')).toHaveCount(1);
    await expect(variant).toHaveValue('mock-model-v1');
    await page.getByPlaceholder('Playground name').fill(playground);
    await page.getByPlaceholder('Ask a question or add a new user prompt...').fill(prompt);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Last saved', { exact: false })).toBeVisible();
    await page.reload();
    await page.locator('select').filter({ has: page.getByRole('option', { name: playground, exact: true }) })
      .selectOption({ label: playground });
    await expect(page.getByPlaceholder('Ask a question or add a new user prompt...')).toHaveValue(prompt);

    await expect(variant).toHaveValue('mock-model-v1');
    await page.getByRole('button', { name: 'Run', exact: true }).first().click();
    await expect(page.getByText(expected, { exact: true }).first())
      .toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Trace', exact: true }).first().click();
    await page.getByRole('button', { name: 'Good', exact: true }).click();
    await page.getByLabel('Select Dataset').selectOption({ label: dataset });
    await page.getByRole('button', { name: 'Add as Gold' }).click();
    await page.getByRole('link', { name: 'View Dataset' }).click();
    await expect(page.getByRole('heading', { name: dataset })).toBeVisible();
    await expect(page.getByText(expected, { exact: false })).toBeVisible();

    await page.goto('/labs');
    await page.locator('select').filter({ has: page.getByRole('option', { name: playground, exact: true }) })
      .selectOption({ label: playground });
    await page.locator('select').filter({ has: page.getByRole('option', { name: 'Select dataset', exact: true }) })
      .selectOption({ label: dataset });
    await page.getByPlaceholder('Name your experiment').fill(experiment);
    await page.getByRole('button', { name: 'Snapshot', exact: true }).click();
    await page.getByRole('button', { name: 'Open experiment' }).click();
    await expect(page.getByRole('heading', { name: experiment })).toBeVisible();
    await page.getByRole('button', { name: 'Run Version' }).click();
    await expect(page.getByRole('button', { name: /completed.*Avg 1\.00/i }))
      .toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: /Check the refund eligibility/ }).click({ timeout: 30_000 });
    await expect(page.getByText(expected, { exact: true })).toHaveCount(2);
    await expect(page).toHaveURL(/result=rr_/);
    const original = new URL(page.url());
    await page.reload();
    await expect(page.getByText(expected, { exact: true })).toHaveCount(2);
    await page.getByRole('button', { name: 'Run Version' }).click();
    await expect(page.getByRole('button', { name: /completed.*Avg 1\.00/i }))
      .toHaveCount(2, { timeout: 30_000 });
    expect(new URL(page.url()).searchParams.get('run')).not.toBe(original.searchParams.get('run'));
    expect(new URL(page.url()).searchParams.has('result')).toBe(false);
    await page.getByRole('button', { name: /Check the refund eligibility/ }).click();
    await expect(page).toHaveURL(/result=rr_/);
    expect(new URL(page.url()).searchParams.get('result')).not.toBe(original.searchParams.get('result'));
    await expect(page.getByText(/(?:exact_match|Exact Match): 1\.00/i)).toBeVisible();
  });
});
