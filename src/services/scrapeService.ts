import axios from "axios";
import * as cheerio from "cheerio";

export interface EmailData {
  link: string;
  subject: string;
  tags: string[];
  source: string;
  image?: string;
  date?: string;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getRandomUserAgent = () => {
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0'
  ];
  return userAgents[Math.floor(Math.random() * userAgents.length)];
};

export const scrapeMilledService = async (query: string, limit: number): Promise<EmailData[]> => {
  try {
    console.log(`[MILLED SERVICE] Starting scrape for brand: ${query}, limit: ${limit}`);

    // Use direct brand page URL, not search
    const brandSlug = query.toLowerCase().replace(/[^a-z0-9]/g, '');
    const url = `https://milled.com/${brandSlug}`;

    console.log(`[MILLED SERVICE] URL: ${url}`);

    // Random delay to avoid rate limiting
    await delay(Math.random() * 2000 + 1000);

    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': getRandomUserAgent(),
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
      timeout: 15000,
      maxRedirects: 5
    });

    console.log(`[MILLED SERVICE] Response received, data length: ${data.length}`);

    const $ = cheerio.load(data);
    const results: EmailData[] = [];

    // Multiple selectors to try for Milled brand pages
    const selectors = [
      '.email',
      '.email-item',
      '.brand-email',
      '[data-testid="email-item"]',
      '.milled-email',
      '.email-card',
      'a[href*="/emails/"]',
      '.email-list-item',
      '.campaign'
    ];

    console.log(`[MILLED SERVICE] Trying ${selectors.length} different selectors`);

    for (const selector of selectors) {
      const elements = $(selector);
      console.log(`[MILLED SERVICE] Selector "${selector}" found ${elements.length} elements`);

      if (elements.length > 0) {
        elements.each((_, el) => {
          if (results.length >= limit) return;

          const $el = $(el);

          // Try multiple ways to get the title/subject
          const title = $el.find('.subject').text().trim() ||
                       $el.find('h3').text().trim() ||
                       $el.find('.title').text().trim() ||
                       $el.find('[data-testid="subject"]').text().trim() ||
                       $el.find('.email-title').text().trim() ||
                       $el.attr('title') || '';

          // Try multiple ways to get the link
          let link = $el.find('a').attr('href') || $el.attr('href') || '';
          if (link && !link.startsWith('http')) {
            link = `https://milled.com${link}`;
          }

          // Try to get date
          const date = $el.find('.date').text().trim() ||
                      $el.find('.timestamp').text().trim() ||
                      $el.find('[data-testid="date"]').text().trim() || '';

          // Try to get brand
          const brand = $el.find('.brand').text().trim() ||
                       $el.find('.sender').text().trim() || '';

          // Try to get image
          let image = $el.find('img').attr('src') || $el.find('img').attr('data-src') || '';
          if (image && !image.startsWith('http')) {
            image = `https://milled.com${image}`;
          }

          if (title && link) {
            console.log(`[MILLED SERVICE] Found email: ${title.substring(0, 50)}...`);
            results.push({
              link,
              subject: title,
              tags: [brand, query].filter(Boolean),
              source: "milled",
              date,
              image
            });
          }
        });

        if (results.length > 0) {
          console.log(`[MILLED SERVICE] Successfully found ${results.length} results with selector: ${selector}`);
          break;
        }
      }
    }

    console.log(`[MILLED SERVICE] Final results count: ${results.length}`);
    return results.slice(0, limit);

  } catch (error: any) {
    console.error('[MILLED SERVICE] Error occurred:', error.message);
    console.error('[MILLED SERVICE] Stack trace:', error.stack);
    throw new Error(`Failed to scrape Milled: ${error.message}`);
  }
};

export const scrapeRGEService = async (category: string, limit: number): Promise<EmailData[]> => {
  try {
    console.log(`[RGE SERVICE] Starting scrape for category: ${category}, limit: ${limit}`);

    const base = "https://reallygoodemails.com";
    const url = `${base}/emails/${category}`;

    console.log(`[RGE SERVICE] URL: ${url}`);

    await delay(Math.random() * 2000 + 1000);

    const { data } = await axios.get(url, {
      headers: {
        "User-Agent": getRandomUserAgent(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Referer': 'https://reallygoodemails.com'
      },
      timeout: 15000
    });

    console.log(`[RGE SERVICE] Response received, data length: ${data.length}`);

    const $ = cheerio.load(data);
    const results: EmailData[] = [];

    const selectors = [
      "a.email-teaser",
      ".email-item",
      ".grid-item",
      "[data-testid='email-card']",
      ".email-card",
      "a[href*='/emails/']",
      ".item-link",
      ".email"
    ];

    console.log(`[RGE SERVICE] Trying ${selectors.length} different selectors`);

    for (const selector of selectors) {
      const elements = $(selector);
      console.log(`[RGE SERVICE] Selector "${selector}" found ${elements.length} elements`);

      if (elements.length > 0) {
        elements.slice(0, limit).each((_, el) => {
          if (results.length >= limit) return;

          const $el = $(el);
          const href = $el.attr("href") || $el.find('a').attr('href') || "";
          const link = href.startsWith('http') ? href : `${base}${href}`;

          const subject = $el.find("h3").text().trim() ||
                         $el.find(".subject").text().trim() ||
                         $el.find(".title").text().trim() ||
                         $el.find(".email-title").text().trim() ||
                         $el.attr('title') || '';

          const brand = $el.find(".brand").text().trim() ||
                       $el.find(".sender").text().trim() || '';

          const date = $el.find(".date").text().trim() ||
                      $el.find(".timestamp").text().trim() || '';

          let image = $el.find('img').attr('src') || $el.find('img').attr('data-src') || '';
          if (image && !image.startsWith('http')) {
            image = `${base}${image}`;
          }

          // Get tags
          const tags = $el.find('.tag').map((_, tag) => $(tag).text().trim()).get();

          if (subject && link) {
            console.log(`[RGE SERVICE] Found email: ${subject.substring(0, 50)}...`);
            results.push({
              link,
              subject,
              tags: [brand, category, ...tags].filter(Boolean),
              source: "rge",
              date,
              image
            });
          }
        });

        if (results.length > 0) {
          console.log(`[RGE SERVICE] Successfully found ${results.length} results with selector: ${selector}`);
          break;
        }
      }
    }

    console.log(`[RGE SERVICE] Final results count: ${results.length}`);
    return results.slice(0, limit);

  } catch (error: any) {
    console.error('[RGE SERVICE] Error occurred:', error.message);
    console.error('[RGE SERVICE] Stack trace:', error.stack);
    throw new Error(`Failed to scrape RGE: ${error.message}`);
  }
};