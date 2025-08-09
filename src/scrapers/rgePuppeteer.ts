import { PuppeteerScraper } from './puppeteerScraper';

export interface RGEEmail {
  title: string;
  link: string;
  image: string;
  tags: string[];
  category?: string;
}

export async function scrapeRGEWithPuppeteer(brandSlug: string, limit = 5): Promise<RGEEmail[]> {
  console.log(`[RGE PUPPETEER] Starting scrape for brandSlug: ${brandSlug}, limit: ${limit}`);

  const scraper = new PuppeteerScraper();
  let page;

  try {
    page = await scraper.getPage();
    const url = `https://reallygoodemails.com/emails/${brandSlug}`;

    console.log(`[RGE PUPPETEER] Navigating to: ${url}`);

    await page.goto(url, {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    // Wait for potential Cloudflare challenge
    await scraper.waitForCloudflareChallenge(page);

    // Additional wait for content to load
    await scraper.delay(3000);

    const emails = await page.evaluate((limitCount) => {
      console.log('[RGE PUPPETEER] Evaluating page content...');

      const results: RGEEmail[] = [];
      const selectors = [
        'a.email-teaser',
        '.email-item',
        '.grid-item',
        '[data-testid="email-card"]',
        '.email-card',
        'a[href*="/emails/"]'
      ];

      for (const selector of selectors) {
        console.log(`[RGE PUPPETEER] Trying selector: ${selector}`);
        const elements = document.querySelectorAll(selector);
        console.log(`[RGE PUPPETEER] Found ${elements.length} elements with selector: ${selector}`);

        if (elements.length > 0) {
          elements.forEach((el) => {
            if (results.length >= limitCount) return;

            // Get link
            let link = el.getAttribute('href') || '';
            if (link && !link.startsWith('http')) {
              link = `https://reallygoodemails.com${link}`;
            }

            // Get title
            const titleEl = el.querySelector('.email-title, h3, .title') || el;
            const title = titleEl?.textContent?.trim() || el.getAttribute('title') || '';

            // Get image
            const imgEl = el.querySelector('img');
            let image = imgEl?.getAttribute('src') || imgEl?.getAttribute('data-src') || '';
            if (image && !image.startsWith('http')) {
              image = `https://reallygoodemails.com${image}`;
            }

            // Get tags
            const tagElements = el.querySelectorAll('.tag, .category, .text-xs');
            const tags = Array.from(tagElements).map(tag => tag.textContent?.trim()).filter(Boolean) as string[];

            if (title && link) {
              console.log(`[RGE PUPPETEER] Found email: ${title.substring(0, 50)}...`);
              results.push({
                title,
                link,
                image,
                tags
              });
            }
          });

          if (results.length > 0) {
            console.log(`[RGE PUPPETEER] Successfully found ${results.length} results with selector: ${selector}`);
            break;
          }
        }
      }

      return results;
    }, limit);

    console.log(`[RGE PUPPETEER] Found ${emails.length} emails for ${brandSlug}`);
    return emails;

  } catch (error) {
    console.error(`[RGE PUPPETEER] Error scraping RGE for ${brandSlug}:`, error);
    throw error;
  } finally {
    if (page) {
      await scraper.closePage(page);
    }
    await scraper.close();
  }
}