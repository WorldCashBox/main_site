/**
 * Full QA test for WorldCashbox site (playwright-interactive methodology)
 * Run: node scripts/qa-full-test.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'http://127.0.0.1:3000';
const SCREENSHOTS = join(process.cwd(), 'scripts', 'qa-screenshots');

const results = { passed: [], failed: [], warnings: [] };

function pass(name, detail = '') {
  results.passed.push({ name, detail });
  console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, detail = '') {
  results.failed.push({ name, detail });
  console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
}

function warn(name, detail = '') {
  results.warnings.push({ name, detail });
  console.warn(`  ⚠ ${name}${detail ? ` — ${detail}` : ''}`);
}

async function checkPageLoads(page, path, expectedTitlePart) {
  const res = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const status = res?.status() ?? 0;
  const title = await page.title();
  if (status >= 400) {
    fail(`Page ${path}`, `HTTP ${status}`);
    return false;
  }
  if (expectedTitlePart && !title.toLowerCase().includes(expectedTitlePart.toLowerCase())) {
    warn(`Page ${path} title`, `Expected "${expectedTitlePart}", got "${title}"`);
  }
  pass(`Page ${path}`, `HTTP ${status}, title: ${title.slice(0, 60)}`);
  return true;
}

async function screenshot(page, name) {
  mkdirSync(SCREENSHOTS, { recursive: true });
  const file = join(SCREENSHOTS, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 85, fullPage: false });
  return file;
}

async function run() {
  console.log('\n=== WorldCashbox Full QA ===\n');
  mkdirSync(SCREENSHOTS, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await context.newPage();

  // --- 1. Home page ---
  console.log('\n[1] Home page');
  await checkPageLoads(page, '/', 'WorldCashbox');
  await page.waitForTimeout(2000);

  const hero = page.locator('h1').first();
  if (await hero.isVisible()) pass('Hero h1 visible');
  else fail('Hero h1 visible', 'not found');

  const logo = page.getByText('WorldCashbox', { exact: false }).first();
  if (await logo.isVisible()) pass('Logo visible');
  else fail('Logo visible');

  const products = page.locator('[class*="ProductCard"], article, .grid').first();
  await page.waitForTimeout(1500);
  const productCards = page.locator('text=В корзину');
  const cardCount = await productCards.count();
  if (cardCount > 0) pass('Product cards with "В корзину"', `${cardCount} buttons`);
  else warn('Product cards', 'No "В корзину" buttons found — products may be empty');

  const faq = page.getByText(/часто задаваемые|FAQ|вопрос/i).first();
  if (await faq.isVisible({ timeout: 3000 }).catch(() => false)) pass('FAQ section visible');
  else warn('FAQ section', 'not clearly visible');

  await screenshot(page, '01-home-desktop');

  const viewport = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
  }));
  pass('Viewport metrics', JSON.stringify(viewport));

  // --- 2. Navigation pages ---
  console.log('\n[2] Main navigation pages');
  const navPages = [
    ['/about', ''],
    ['/catalog', ''],
    ['/oborudovaniekatalog', ''],
    ['/contacts', ''],
    ['/promotions', ''],
    ['/spisokuslug', ''],
    ['/blog', ''],
    ['/privacy', ''],
    ['/business/restaurant', ''],
    ['/business/retail', ''],
    ['/business/services', ''],
    ['/videonabludenie', ''],
    ['/programmnoeobespechenie', ''],
    ['/avtomatizatsciaobshepita', ''],
    ['/gotovye-komplekty', ''],
    ['/datamobile', ''],
  ];

  for (const [path] of navPages) {
    await checkPageLoads(page, path, '');
  }

  // --- 3. Catalog subcategories ---
  console.log('\n[3] Catalog subcategories');
  const catalogPages = [
    '/catalog/fiscalnyeregistratory',
    '/catalog/onlainkassy',
    '/catalog/skanery',
    '/catalog/tsd',
    '/catalog/raskhodnyematerialy',
    '/catalog/printerchekov',
    '/catalog/scales',
  ];
  for (const path of catalogPages) {
    await checkPageLoads(page, path, '');
  }

  // --- 4. Cart flow ---
  console.log('\n[4] Cart functionality');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  const cartBtn = page.locator('button').filter({ has: page.locator('[class*="ShoppingCart"], svg') }).last();
  const headerCart = page.locator('header button').filter({ hasText: /^\d*$/ }).or(
    page.locator('header').getByRole('button').filter({ has: page.locator('svg') })
  );

  // Open empty cart
  try {
    await page.getByRole('button', { name: /Корзина/i }).click();
    await page.waitForTimeout(800);
    const emptyCart = page.getByText('Корзина пуста');
    if (await emptyCart.isVisible({ timeout: 3000 })) pass('Empty cart opens');
    else fail('Empty cart opens', 'modal not shown');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const closeBtn = page.locator('button').filter({ has: page.locator('svg.lucide-x') }).first();
    if (await page.getByText('Корзина пуста').isVisible().catch(() => false)) {
      await closeBtn.click();
    }
  } catch (e) {
    fail('Empty cart opens', e.message);
  }

  // Add product to cart
  const addBtn = page.getByRole('button', { name: 'В корзину' }).first();
  if (await addBtn.count() > 0) {
    await addBtn.click();
    await page.waitForTimeout(1000);
    const toast = page.locator('[class*="toast"], [role="alert"]').first();
    if (await toast.isVisible({ timeout: 2000 }).catch(() => false)) pass('Add to cart toast');
    else pass('Add to cart clicked', 'no toast detected but click succeeded');

    // Open cart with item
    await page.getByRole('button', { name: /Корзина/i }).click();
    await page.waitForTimeout(800);
    const hasItem = !(await page.getByText('Корзина пуста').isVisible().catch(() => false));
    if (hasItem) pass('Cart shows added item');
    else fail('Cart shows added item');

    await screenshot(page, '02-cart-with-item');

    // Close cart
    await page.locator('.fixed.inset-0 button').first().click().catch(() => page.keyboard.press('Escape'));
  } else {
    warn('Add to cart', 'No products available to test');
  }

  // --- 5. Catalog dropdown ---
  console.log('\n[5] Header dropdowns (desktop)');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  const catalogBtn = page.getByRole('button', { name: /Каталог/i }).first();
  if (await catalogBtn.isVisible()) {
    await catalogBtn.click();
    await page.waitForTimeout(400);
    const catalogLink = page.getByRole('link', { name: /Все категории|Оборудование/i }).first();
    if (await catalogLink.isVisible()) pass('Catalog dropdown opens');
    else fail('Catalog dropdown opens');
    await screenshot(page, '03-catalog-dropdown');
  }

  // --- 6. Business assistant ---
  console.log('\n[6] Business assistant');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  try {
    const contactBtn = page.getByRole('button', { name: 'Связаться' });
    if (await contactBtn.isVisible()) {
      await contactBtn.click();
      await page.waitForTimeout(1500);
      const assistantVisible = await page.locator('text=/бизнес|решени|подбор|менеджер/i').first().isVisible({ timeout: 5000 }).catch(() => false);
      if (assistantVisible) {
        pass('Business assistant opens via "Связаться"');
        await screenshot(page, '04-assistant');
      } else {
        warn('Business assistant', 'panel not clearly visible after click');
      }
    } else {
      warn('Business assistant', '"Связаться" button not found');
    }
  } catch (e) {
    warn('Business assistant', e.message);
  }

  // --- 7. API endpoints ---
  console.log('\n[7] API endpoints');
  const apiChecks = [
    ['/api/products', 200],
    ['/api/promotions', 200],
  ];
  for (const [path, expected] of apiChecks) {
    const res = await page.request.get(`${BASE}${path}`);
    if (res.status() === expected) pass(`API ${path}`, `HTTP ${res.status()}`);
    else fail(`API ${path}`, `HTTP ${res.status()}, expected ${expected}`);
    const json = await res.json().catch(() => null);
    if (json?.products !== undefined) pass(`API ${path} products`, `${json.products.length} items`);
    if (json?.promotions !== undefined) pass(`API ${path} promotions`, `${(json.promotions || []).length} items`);
  }

  // --- 8. Admin login page ---
  console.log('\n[8] Admin login');
  await checkPageLoads(page, '/admin/login', '');
  const loginForm = page.locator('form').first();
  if (await loginForm.isVisible()) pass('Admin login form visible');
  else fail('Admin login form visible');
  const usernameInput = page.locator('input[type="text"], input[name="username"], input[placeholder*="логин" i]').first();
  const passwordInput = page.locator('input[type="password"]').first();
  if (await usernameInput.isVisible() && await passwordInput.isVisible()) pass('Login fields present');
  else fail('Login fields present');

  // Test invalid login
  await usernameInput.fill('invalid_test_user');
  await passwordInput.fill('wrong_password');
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(1500);
  const errorMsg = page.getByText(/неверн/i);
  if (await errorMsg.isVisible({ timeout: 3000 }).catch(() => false)) pass('Invalid login shows error');
  else warn('Invalid login', 'error message not shown (may need env credentials)');

  await screenshot(page, '05-admin-login');

  // --- 9. Product detail page ---
  console.log('\n[9] Product detail page');
  const productsRes = await page.request.get(`${BASE}/api/products`);
  const productsData = await productsRes.json();
  const firstProduct = productsData?.products?.[0];
  if (firstProduct?.id) {
    await checkPageLoads(page, `/products/${firstProduct.id}`, firstProduct.name?.slice(0, 10) || '');
    await page.waitForTimeout(1500);
    await screenshot(page, '06-product-detail');
    pass('Product detail', firstProduct.name?.slice(0, 40));
  } else {
    warn('Product detail', 'No products in API to test');
  }

  // --- 10. Contacts page form ---
  console.log('\n[10] Contacts page');
  await page.goto(`${BASE}/contacts`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  const phoneLink = page.locator('a[href^="tel:"]').first();
  if (await phoneLink.count() > 0) pass('Phone link on contacts');
  else warn('Contacts phone link', 'not found');
  await screenshot(page, '07-contacts');

  // --- 11. Mobile viewport ---
  console.log('\n[11] Mobile viewport (390x844)');
  await context.close();
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto(BASE, { waitUntil: 'domcontentloaded' });
  await mobilePage.waitForTimeout(2000);

  const mobileMenuBtn = mobilePage.locator('button').filter({ has: mobilePage.locator('svg') }).first();
  const hamburger = mobilePage.locator('header button.lg\\:hidden, header button.md\\:hidden, header button').first();
  try {
    const menuToggle = mobilePage.locator('header button.md\\:hidden').last();
    await menuToggle.click();
    await mobilePage.waitForTimeout(500);
    const mobileNav = mobilePage.getByRole('link', { name: 'О нас' });
    if (await mobileNav.isVisible({ timeout: 2000 })) pass('Mobile menu opens');
    else fail('Mobile menu opens');
    await screenshot(mobilePage, '08-mobile-menu');
  } catch (e) {
    fail('Mobile menu', e.message);
  }

  await mobilePage.goto(`${BASE}/catalog`, { waitUntil: 'domcontentloaded' });
  await mobilePage.waitForTimeout(1000);
  const mobileMetrics = await mobilePage.evaluate(() => ({
    innerWidth: window.innerWidth,
    canScrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
  if (!mobileMetrics.canScrollX) pass('Mobile catalog no horizontal scroll');
  else warn('Mobile catalog', 'horizontal scroll detected');
  await screenshot(mobilePage, '09-mobile-catalog');

  await mobileContext.close();
  await browser.close();

  // --- Report ---
  console.log('\n=== QA SUMMARY ===');
  console.log(`Passed:   ${results.passed.length}`);
  console.log(`Failed:   ${results.failed.length}`);
  console.log(`Warnings: ${results.warnings.length}`);

  if (results.failed.length > 0) {
    console.log('\nFAILURES:');
    results.failed.forEach((f) => console.log(`  - ${f.name}: ${f.detail}`));
  }
  if (results.warnings.length > 0) {
    console.log('\nWARNINGS:');
    results.warnings.forEach((w) => console.log(`  - ${w.name}: ${w.detail}`));
  }

  const report = {
    timestamp: new Date().toISOString(),
    base: BASE,
    passed: results.passed.length,
    failed: results.failed.length,
    warnings: results.warnings.length,
    failures: results.failed,
    warningsList: results.warnings,
    screenshotsDir: SCREENSHOTS,
  };
  writeFileSync(join(SCREENSHOTS, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`\nScreenshots: ${SCREENSHOTS}`);
  console.log(`Report: ${join(SCREENSHOTS, 'report.json')}\n`);

  process.exit(results.failed.length > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(2);
});
