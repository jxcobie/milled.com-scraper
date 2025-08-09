import { PuppeteerScraper } from './puppeteerScraper';

export interface MilledEmail {
  title: string;
  link: string;
  date: string;
  brand?: string;
  preview?: string;
}

export async function scrapeMilledWithPuppeteer(brandName: string, limit = 5): Promise<MilledEmail[]> {
  console.log(`[MILLED PUPPETEER] Starting scrape for brand: ${brandName}, limit: ${limit}`);

  const scraper = new PuppeteerScraper();
  let page;

  try {
    page = await scraper.getPage();

    // Use direct brand page URL - convert brand name to slug format
    const brandSlug = brandName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const url = `https://milled.com/${brandSlug}`;

    console.log(`[MILLED PUPPETEER] Navigating to: ${url}`);

    await page.goto(url, {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    // Wait for potential Cloudflare challenge
    await scraper.waitForCloudflareChallenge(page);

    // Additional wait for content to load
    await scraper.delay(3000);

    const emails = await page.evaluate((limitCount, originalBrandName) => {
      console.log('[MILLED PUPPETEER] Evaluating page content...');

      const results: MilledEmail[] = [];

      // Selectors for brand page emails (different from search results)
      const selectors = [
        '.email',
        '.email-item',
        '.brand-email',
        '[data-testid="email-item"]',
        '.milled-email',
        '.email-card',
        '.email-list-item',
        '.campaign',
        'a[href*="/emails/"]'
      ];

      for (const selector of selectors) {
        console.log(`[MILLED PUPPETEER] Trying selector: ${selector}`);
        const elements = document.querySelectorAll(selector);
        console.log(`[MILLED PUPPETEER] Found ${elements.length} elements with selector: ${selector}`);

        if (elements.length > 0) {
          elements.forEach((el, index) => {
            if (results.length >= limitCount) return;

            // Try multiple ways to extract title/subject
            const titleEl = el.querySelector('.subject, h3, .title, [data-testid="subject"], .email-title, .campaign-title') || el;
            const title = titleEl?.textContent?.trim() || el.getAttribute('title') || '';

            // Try multiple ways to extract link
            const linkEl = el.querySelector('a') || el;
            let link = linkEl?.getAttribute('href') || '';
            if (link && !link.startsWith('http')) {
              link = `https://milled.com${link}`;
            }

            // Try to extract date
            const dateEl = el.querySelector('.date, .timestamp, [data-testid="date"], .sent-date');
            const date = dateEl?.textContent?.trim() || '';

            // Try to extract brand (might be redundant for brand pages)
            const brandEl = el.querySelector('.brand, .sender');
            const brand = brandEl?.textContent?.trim() || originalBrandName;

            // Try to extract preview/snippet
            const previewEl = el.querySelector('.preview, .snippet, .description, .email-preview');
            const preview = previewEl?.textContent?.trim() || '';

            if (title && link) {
              console.log(`[MILLED PUPPETEER] Found email: ${title.substring(0, 50)}...`);
              results.push({
                title,
                link,
                date,
                brand,
                preview
              });
            }
          });

          if (results.length > 0) {
            console.log(`[MILLED PUPPETEER] Successfully found ${results.length} results with selector: ${selector}`);
            break;
          }
        }
      }

      return results;
    }, limit, brandName);

    console.log(`[MILLED PUPPETEER] Found ${emails.length} emails for ${brandName}`);
    return emails;

  } catch (error) {
    console.error(`[MILLED PUPPETEER] Error scraping Milled for ${brandName}:`, error);
    throw error;
  } finally {
    if (page) {
      await scraper.closePage(page);
    }
    await scraper.close();
  }
}