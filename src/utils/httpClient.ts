import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { getProxyConfig } from '../config/proxy';
import { rateLimiter } from './rateLimiter';

class HttpClient {
  private client: AxiosInstance;
  private userAgents: string[];

  constructor() {
    const proxyConfig = getProxyConfig();

    this.userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:109.0) Gecko/20100101 Firefox/121.0'
    ];

    const config: AxiosRequestConfig = {
      timeout: 15000,
      maxRedirects: 5,
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Cache-Control': 'no-cache'
      }
    };

    // Add proxy if configured
    if (proxyConfig) {
      const proxyUrl = proxyConfig.auth
        ? `http://${proxyConfig.auth.username}:${proxyConfig.auth.password}@${proxyConfig.host}:${proxyConfig.port}`
        : `http://${proxyConfig.host}:${proxyConfig.port}`;

      config.httpsAgent = new HttpsProxyAgent(proxyUrl);
      console.log(`[HTTP CLIENT] Using proxy: ${proxyConfig.host}:${proxyConfig.port}`);
    }

    this.client = axios.create(config);

    // Add request interceptor for rate limiting and user agent rotation
    this.client.interceptors.request.use(async (config) => {
      // Apply rate limiting
      const key = new URL(config.url || '').hostname || 'default';
      await rateLimiter.waitForSlot(key);

      // Rotate user agent
      config.headers = config.headers || {};
      config.headers['User-Agent'] = this.getRandomUserAgent();

      console.log(`[HTTP CLIENT] Request to ${config.url} with User-Agent: ${config.headers['User-Agent']?.substring(0, 50)}...`);
      return config;
    });

    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        console.log(`[HTTP CLIENT] Success: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error(`[HTTP CLIENT] Error: ${error.response?.status || 'NO_STATUS'} ${error.config?.url}`);
        console.error(`[HTTP CLIENT] Error message: ${error.message}`);
        return Promise.reject(error);
      }
    );
  }

  private getRandomUserAgent(): string {
    return this.userAgents[Math.floor(Math.random() * this.userAgents.length)];
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async get(url: string, config?: AxiosRequestConfig, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`[HTTP CLIENT] GET attempt ${attempt}/${retries}: ${url}`);

        const response = await this.client.get(url, config);
        return response;

      } catch (error: any) {
        console.error(`[HTTP CLIENT] Attempt ${attempt} failed:`, error.message);

        if (attempt === retries) {
          throw error;
        }

        // Exponential backoff
        const delayMs = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
        console.log(`[HTTP CLIENT] Retrying in ${delayMs}ms...`);
        await this.delay(delayMs);
      }
    }
  }

  async post(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.client.post(url, data, config);
  }

  async put(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.client.put(url, data, config);
  }

  async delete(url: string, config?: AxiosRequestConfig) {
    return this.client.delete(url, config);
  }
}

export const httpClient = new HttpClient();