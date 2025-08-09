import { Request, Response } from "express";
import { scrapeMilledWithPuppeteer } from "../scrapers/milledPuppeteer";
import { scrapeRGEWithPuppeteer } from "../scrapers/rgePuppeteer";

export const scrapePuppeteerMilled = async (req: Request, res: Response) => {
  try {
    const { query, limit } = req.query;
    const data = await scrapeMilledWithPuppeteer(String(query || "nike"), Number(limit) || 5);
    res.json({
      success: true,
      count: data.length,
      data
    });
  } catch (error: any) {
    console.error('Milled scraping error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      details: 'Failed to scrape Milled with Puppeteer'
    });
  }
};

export const scrapePuppeteerRGE = async (req: Request, res: Response) => {
  try {
    const { category, limit } = req.query;
    const data = await scrapeRGEWithPuppeteer(String(category || "nike"), Number(limit) || 5);
    res.json({
      success: true,
      count: data.length,
      data
    });
  } catch (error: any) {
    console.error('RGE scraping error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      details: 'Failed to scrape RGE with Puppeteer'
    });
  }
};