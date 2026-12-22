import { chromium } from 'playwright-core';
import { build, preview } from 'vite';

/**
 * Builds the game, serves the build, and runs `task(page, url)` in headless Chrome.
 * Uses the installed Google Chrome, or the browser at CHROME_PATH.
 */
export async function withGame(viewport, task) {
  await build({ logLevel: 'warn' });
  const server = await preview({ preview: { port: 4180 }, logLevel: 'warn' });
  let browser;
  try {
    const executablePath = process.env.CHROME_PATH;
    browser = await chromium.launch({
      ...(executablePath ? { executablePath } : { channel: 'chrome' }),
      // The first flag allows WebGL on machines without a graphics card.
      args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
    });
    const page = await browser.newPage({ viewport });
    return await task(page, server.resolvedUrls.local[0]);
  } finally {
    await browser?.close();
    await server.close();
  }
}
