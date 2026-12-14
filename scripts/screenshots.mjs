import { execFileSync } from 'node:child_process';
import { mkdtemp, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const names = ['home', 'category', 'environment', 'desktop-window'];
const requested = process.argv.slice(2);
const targets = new Set(requested.length ? requested : names);
for (const name of targets) {
  if (!names.includes(name)) throw new Error('可选截图：' + names.join(', '));
}

function preview(...args) {
  if (process.env.HB_PREVIEW_PORT) args.push('--port', process.env.HB_PREVIEW_PORT);
  return JSON.parse(execFileSync('hb-sdk', ['dev', 'preview', ...args], { encoding: 'utf8' }));
}

const info = preview('open');
if (resolve(info.projectRoot) !== process.cwd()) throw new Error('调试台未绑定当前项目');
const { chromium } = (await import(pathToFileURL(info.playwright.modulePath).href)).default;
const browser = await chromium.connectOverCDP(info.browser.cdpEndpoint);
const temp = await mkdtemp(join(tmpdir(), 'heybox-screenshots-'));
const output = (name) => join(temp, name + '.png');
const page = browser.contexts().flatMap((context) => context.pages())
  .find((tab) => tab.url().split('#')[0] === info.previewUrl);

async function capture(name) {
  const desktop = name === 'desktop-window';
  if (desktop) preview('select', '--preset', 'desktop');
  else preview('select', '--preset', 'pixel-9-pro', '--orientation', 'portrait');
  await page.reload();
  const app = page.frameLocator(info.selectors.app);
  await app.locator('.home-hero img').evaluate((img) => img.decode());
  if (name === 'category') {
    await app.locator('.category-card[data-id="data"]').click();
    await app.locator('.category-pager.is-ready #api-list [data-id="game-save"]').waitFor();
  } else if (name === 'environment') {
    await app.locator('.quick-card[data-id="environment"]').click();
    await app.locator('.workflow-facts').waitFor();
    await app.locator('.workflow-capabilities > summary').click();
  } else if (desktop) {
    await app.locator('.route-home .side-link[data-id="content"]').click();
    await app.locator('#api-list [data-id="sharing"]').click();
    await app.locator('[name="title"]').fill('周末一起打游戏');
    await app.locator('[name="desc"]').fill('周六晚八点，一起挑战隐藏关卡。');
    await app.locator('.scenario-title h1').click();
  }
  await app.locator('body').evaluate(() => document.fonts.ready.then(() => true));
  // Allow the host's page transition to settle before capturing the entire device.
  await page.waitForTimeout(600);
  if (desktop) {
    const bounds = await page.locator('.desktop-window__surface').boundingBox();
    if (!bounds) throw new Error('未找到桌面窗口');
    const { x, y, width, height } = bounds;
    const margin = 19;
    const clip = { x: x - margin, y: y - margin, width: width + 2 * margin, height: height + 2 * margin };
    const fits = await page.evaluate((r) => r.x >= 0 && r.y >= 0 &&
      r.x + r.width <= innerWidth && r.y + r.height <= innerHeight, clip);
    if (!fits) throw new Error('请放大调试台窗口以容纳完整桌面边框');
    await page.screenshot({ path: output(name), clip });
  } else {
    preview('capture', '--scope', 'device', '--scale', 'device', '--output', output(name));
  }
}

try {
  if (!page) throw new Error('未找到 hb-sdk Dev 预览页');
  page.setDefaultTimeout(10000);
  for (const name of targets) {
    // 调试台在设备切换或热更新时会作废正在生成的截图。重新进入场景再截。
    for (let attempt = 1; ; attempt++) {
      try {
        await capture(name);
        break;
      } catch (error) {
        if (attempt >= 3 || !/PREVIEW_CHANGED|CAPTURE_RESTORE_FAILED/.test(error.stderr ?? '')) throw error;
        await page.waitForTimeout(1000);
      }
    }
  }
  for (const name of targets) {
    const path = join('docs', 'screenshots', name + '.png');
    await copyFile(output(name), path);
    console.log(path);
  }
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
}
