// src/scrapers/reallyGoodEmails.ts
import axios from 'axios';
import * as cheerio from 'cheerio';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function scrapeReallyGoodEmails(brandSlug: string, limit = 5) {
  try {
    const url = `https://reallygoodemails.com/emails/${brandSlug}`;

    // Add delay to avoid being flagged
    await delay(Math.random() * 2000 + 1000);

    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'cross-site',
        'Sec-Fetch-User': '?1',
        'Cache-Control': 'max-age=0',
        'Referer': 'https://reallygoodemails.com/'
      },
      timeout: 10000,
      maxRedirects: 5
    });

    const $ = cheerio.load(data);
    const results: { title: string; link: string; image: string; tags?: string[] }[] = [];

    // Try multiple selectors
    const emailSelectors = [
      'a.email-teaser',
      '.email-item',
      '.grid-item',
      '[data-testid="email-card"]',
      '.email-card'
    ];

    for (const selector of emailSelectors) {
      if ($(selector).length > 0) {
        $(selector).each((_, el) => {
          const $el = $(el);

          let link = $el.attr('href') || $el.find('a').attr('href') || '';
          if (link && !link.startsWith('http')) {
            link = `https://reallygoodemails.com${link}`;
          }

          const title = $el.find('.email-title').text().trim() ||
                       $el.find('h3').text().trim() ||
                       $el.find('.title').text().trim() ||
                       $el.attr('title') || '';

          let image = $el.find('img').attr('src') ||
                     $el.find('img').attr('data-src') || '';
          if (image && !image.startsWith('http')) {
            image = `https://reallygoodemails.com${image}`;
          }

          // Extract tags if available
          const tags = $el.find('.tag').map((_, tag) => $(tag).text().trim()).get();

          if (title && link && results.length < limit) {
            results.push({ title, link, image, tags });
          }
        });

        if (results.length > 0) break;
      }
    }

    return results.slice(0, limit);
  } catch (error) {
    console.error('ReallyGoodEmails scraping error:', error);
    throw error;
  }
}