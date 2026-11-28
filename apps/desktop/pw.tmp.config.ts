import base from '/home/user/windgets/apps/desktop/playwright.config';
export default { ...base, testDir: '/home/user/windgets/apps/desktop/e2e', use: { ...base.use, launchOptions: { executablePath: '/opt/pw-browsers/chromium' } } };
