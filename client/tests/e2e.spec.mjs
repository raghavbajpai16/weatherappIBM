import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';

async function runE2E() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const results = [];
  const startAll = Date.now();

  async function step(name, fn) {
    const t0 = Date.now();
    try {
      await fn();
      const ms = Date.now() - t0;
      results.push({ name, status: 'PASSED', ms });
      console.log(`  [PASS] ${name} (${ms}ms)`);
    } catch (err) {
      const ms = Date.now() - t0;
      results.push({ name, status: 'FAILED', ms, error: err.message });
      console.error(`  [FAIL] ${name} (${ms}ms): ${err.message}`);
      throw err;
    }
  }

  const uniqueEmail = `e2e_${Date.now()}@skycast.test`;

  try {
    await step('1. Registration-to-Dashboard journey', async () => {
      await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
      await page.fill('#register-name', 'E2E Evaluator');
      await page.fill('#register-email', uniqueEmail);
      await page.fill('#register-password', 'secret123');
      await page.fill('#register-confirm', 'secret123');
      await page.click('button[type="submit"]');
      await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });
      await page.waitForSelector('.location-title', { timeout: 10000 });
      const titleText = await page.textContent('.location-title');
      assert.ok(titleText.includes('Kanpur'), `Expected Kanpur, got ${titleText}`);
    });

    await step('2. Current weather & 5-day forecast render with DEMO DATA badge', async () => {
      const demoBadge = await page.textContent('.badge--demo');
      assert.ok(demoBadge.includes('DEMO DATA'));
      const forecastCards = await page.locator('.forecast-card').count();
      assert.equal(forecastCards, 5, 'Expected 5 forecast cards');
    });

    await step('3. Search weather for Mumbai & verify search history updates', async () => {
      await page.fill('#city-search-input', 'Mumbai');
      await page.click('button[type="submit"]');
      await page.waitForFunction(
        () => document.querySelector('.location-title')?.textContent?.includes('Mumbai'),
        { timeout: 10000 }
      );
      const historyCount = await page.locator('.side-panel:nth-of-type(2) .panel-item').count();
      assert.ok(historyCount >= 2, 'Expected at least 2 history items');
    });

    await step('4. Save & remove favourite city', async () => {
      await page.click('button:has-text("Save City")');
      await page.waitForSelector('button:has-text("Saved")', { timeout: 5000 });
      const favText = await page.textContent('.side-panel:nth-of-type(1)');
      assert.ok(favText.includes('Mumbai'));

      await page.click('button[aria-label="Remove Mumbai from favourites"]');
      await page.waitForSelector('button:has-text("Save City")', { timeout: 5000 });
    });

    await step('5. Switch temperature unit to °F and verify update', async () => {
      await page.click('button.unit-btn:has-text("°F")');
      await page.waitForFunction(
        () => document.querySelector('.hero-temp-value')?.textContent?.includes('°F'),
        { timeout: 10000 }
      );
    });

    await step('6. Unknown city displays error state cleanly', async () => {
      await page.fill('#city-search-input', 'AtlantisXYZ');
      await page.click('button[type="submit"]');
      await page.waitForSelector('.error-state', { timeout: 10000 });
      const errText = await page.textContent('.error-state');
      assert.ok(errText.includes('City not found'));
    });

    await step('7. Mobile responsive layout (375px) renders single column & mobile menu', async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.click('button:has-text("Load Kanpur Weather")');
      await page.waitForSelector('.location-title', { timeout: 10000 });
      const mobileToggleVisible = await page.isVisible('.navbar__mobile-toggle');
      assert.equal(mobileToggleVisible, true);
    });

    await step('8. Logout & Login journey', async () => {
      await page.click('.navbar__mobile-toggle');
      await page.click('.navbar__mobile-drawer button:has-text("Logout")');
      await page.waitForURL(`${BASE_URL}/login`, { timeout: 10000 });

      await page.fill('#login-email', uniqueEmail);
      await page.fill('#login-password', 'secret123');
      await page.click('button[type="submit"]');
      await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });
      await page.waitForSelector('.location-title', { timeout: 10000 });
    });
  } finally {
    await browser.close();
  }

  const totalMs = Date.now() - startAll;
  console.log(`\nE2E Summary: ${results.length} passed, 0 failed in ${totalMs}ms`);
}

runE2E().catch((err) => {
  console.error('\nE2E Suite Failed:', err);
  process.exit(1);
});
