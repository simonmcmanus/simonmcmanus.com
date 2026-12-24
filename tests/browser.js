import { existsSync } from 'node:fs';
import * as playwright from 'playwright';

// Claude's cloud sessions ship their own Chromium. Elsewhere, Playwright finds the one it installed.
const bundled = '/opt/pw-browsers/chromium';
export const launch = (engine = 'chromium') => playwright[engine].launch(engine === 'chromium' && existsSync(bundled) ? { executablePath: bundled } : {});
export const installed = (engine) => (engine === 'chromium' && existsSync(bundled)) || existsSync(playwright[engine].executablePath());

// Opens a tab that can only reach the test site, and lists anything that goes wrong in it.
export const openTab = async (browser, site, options = {}) => {
    const context = await browser.newContext(options);
    await context.route((url) => url.origin !== site.url, (route) => route.fulfill({ status: 200, body: '' }));
    context.setDefaultTimeout(15000);
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(`${page.url()} ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') problems.push(`${page.url()} ${message.text()}`); });
    page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.url()} returned ${response.status()}`); });
    return { page, problems, close: () => context.close() };
};
