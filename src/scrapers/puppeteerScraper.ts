import puppeteer, { Browser, Page } from 'puppeteer';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
const puppeteerExtra = require('puppeteer-extra');

puppeteerExtra.use(StealthPlugin());

export class PuppeteerScraper {
  private browser: Browser | null = null;
  private pages: Page[] = [];

  private findSystemChrome(): string | null {
    const { execSync } = require('child_process');
    const os = require('os');

    try {
      if (os.platform() === 'win32') {
        // Windows Chrome paths
        const windowsPaths = [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
          `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
          `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`
        ];

        for (const path of windowsPaths) {
          if (require('fs').existsSync(path)) {
            console.log(`[PUPPETEER] Found system Chrome at: ${path}`);
            return path;
          }
        }
      } else if (os.platform() === 'darwin') {
        // macOS Chrome paths
        const macPaths = [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Chromium.app/Contents/MacOS/Chromium'
        ];

        for (const path of macPaths) {
          if (require('fs').existsSync(path)) {
            console.log(`[PUPPETEER] Found system Chrome at: ${path}`);
            return path;
          }
        }
      } else {
        // Linux - try to find via which command
        try {
          const chromePath = execSync('which google-chrome || which chromium-browser || which chromium',
            { encoding: 'utf8' }).trim();
          if (chromePath) {
            console.log(`[PUPPETEER] Found system Chrome at: ${chromePath}`);
            return chromePath;
          }
        } catch (e) {
          console.log('[PUPPETEER] Could not find Chrome via which command');
        }
      }
    } catch (error) {
      console.log('[PUPPETEER] Error finding system Chrome:', error.message);
    }

    return null;
  }

  delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async initBrowser() {
    if (!this.browser) {
      console.log('[PUPPETEER] Initializing browser...');

      const launchOptions = {
        headless: 'new' as const,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-features=TranslateUI',
          '--disable-ipc-flooding-protection',
          '--window-size=1920,1080'
        ],
        defaultViewport: { width: 1920, height: 1080 }
      };

      try {
        // First try with default Puppeteer Chrome
        console.log('[PUPPETEER] Attempting to use Puppeteer Chrome...');
        this.browser = await puppeteerExtra.launch(launchOptions);
        console.log('[PUPPETEER] Successfully launched with Puppeteer Chrome');

      } catch (error) {
        console.log('[PUPPETEER] Puppeteer Chrome failed, trying system Chrome...');
        console.log('[PUPPETEER] Error:', error.message);

        // Try to find and use system Chrome
        const chromePath = this.findSystemChrome();
        if (chromePath) {
          try {
            this.browser = await puppeteerExtra.launch({
              ...launchOptions,
              executablePath: chromePath
            });
            console.log('[PUPPETEER] Successfully launched with system Chrome');
          } catch (systemChromeError) {
            console.error('[PUPPETEER] System Chrome also failed:', systemChromeError.message);
            throw new Error(`
Failed to launch both Puppeteer Chrome and system Chrome.

Puppeteer Chrome error: ${error.message}
System Chrome error: ${systemChromeError.message}

Solutions:
1. Install Chrome for Puppeteer: npx puppeteer browsers install chrome
2. Install/update system Chrome browser
3. Use the non-Puppeteer scraper endpoints instead
            `.trim());
          }
        } else {
          throw new Error(`
Chrome not found. Please try one of these solutions:

1. Install Chrome for Puppeteer:
   npx puppeteer browsers install chrome

2. Install Google Chrome browser on your system

3. Use the regular scraper endpoints instead:
   - /api/scrape/milled (instead of /api/puppeteer/milled)
   - /api/scrape/rge (instead of /api/puppeteer/rge)

Original error: ${error.message}
          `.trim());
        }
      }
    }
    return this.browser;
  }

  async getPage(): Promise<Page> {
    const browser = await this.initBrowser();
    const page = await browser.newPage();

    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });

    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    });

    this.pages.push(page);
    return page;
  }

  async closePage(page: Page) {
    const index = this.pages.indexOf(page);
    if (index > -1) {
      this.pages.splice(index, 1);
    }
    await page.close();
  }

  async close() {
    for (const page of this.pages) {
      await page.close();
    }
    this.pages = [];

    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async waitForCloudflareChallenge(page: Page, timeout = 30000): Promise<boolean> {
    try {
      const challengeText = await page.$('title');
      if (challengeText) {
        const title = await page.evaluate(el => el.textContent, challengeText);
        if (title?.includes('Just a moment')) {
          console.log('[PUPPETEER] Cloudflare challenge detected, waiting...');
          await page.waitForFunction(
            () => {
              const title = document.querySelector('title');
              return title && !title.textContent?.includes('Just a moment');
            },
            { timeout }
          );
          console.log('[PUPPETEER] Cloudflare challenge completed');
          return true;
        }
      }
      return false;
    } catch (error) {
      console.log('[PUPPETEER] Challenge wait timed out, proceeding anyway');
      return false;
    }
  }
}