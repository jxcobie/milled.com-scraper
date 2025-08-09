import axios from 'axios';
import * as cheerio from 'cheerio';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function scrapeMilled(brandName: string, limit = 5) {
  try {
    console.log(`[MILLED SCRAPER] Starting scrape for brand: ${brandName}, limit: ${limit}`);

    // Use direct brand page URL - convert brand name to slug format
    const brandSlug = brandName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const url = `https://milled.com/${brandSlug}`;

    console.log(`[MILLED SCRAPER] URL: ${url}`);

    await delay(Math.random() * 2000 + 1000);

    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Cache-Control': 'max-age=0',
        'Referer': 'https://google.com'
      },
      timeout: 10000,
      maxRedirects: 5
    });

    console.log(`[MILLED SCRAPER] Response received, data length: ${data.length}`);

    const $ = cheerio.load(data);
    const results: { title: string; link: string; date: string; brand?: string }[] = [];

    // Selectors for brand page emails (different from search results)
    const emailSelectors = [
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

    console.log(`[MILLED SCRAPER] Trying ${emailSelectors.length} different selectors`);

    for (const selector of emailSelectors) {
      const elements = $(selector);
      console.log(`[MILLED SCRAPER] Selector "${selector}" found ${elements.length} elements`);

      if (elements.length > 0) {
        elements.each((_, el) => {
          if (results.length >= limit) return;

          const $el = $(el);

          // Try multiple ways to extract title/subject
          const title = $el.find('.subject').text().trim() ||
                       $el.find('h3').text().trim() ||
                       $el.find('.title').text().trim() ||
                       $el.find('[data-testid="subject"]').text().trim() ||
                       $el.find('.email-title').text().trim() ||
                       $el.find('.campaign-title').text().trim() ||
                       $el.attr('title') ||
                       $el.text().trim().split('\n')[0] || '';

          // Try multiple ways to extract link
          let link = $el.find('a').attr('href') || $el.attr('href') || '';
          if (link && !link.startsWith('http')) {
            link = `https://milled.com${link}`;
          }

          // Try to extract date
          const date = $el.find('.date').text().trim() ||
                      $el.find('.timestamp').text().trim() ||
                      $el.find('[data-testid="date"]').text().trim() ||
                      $el.find('.sent-date').text().trim() || '';

          // Try to extract brand (might be redundant for brand pages)
          const brand = $el.find('.brand').text().trim() ||
                       $el.find('.sender').text().trim() ||
                       brandName;

          if (title && link) {
            console.log(`[MILLED SCRAPER] Found email: ${title.substring(0, 50)}...`);
            results.push({ title, link, date, brand });
          }
        });

        if (results.length > 0) {
          console.log(`[MILLED SCRAPER] Successfully found ${results.length} results with selector: ${selector}`);
          break;
        }
      }
    }

    console.log(`[MILLED SCRAPER] Final results count: ${results.length}`);
    return results.slice(0, limit);

  } catch (error) {
    console.error('[MILLED SCRAPER] Error:', error);
    throw error;
  }
}