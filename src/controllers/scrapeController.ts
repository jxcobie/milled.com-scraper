import { Request, Response } from "express";
import { scrapeMilledService, scrapeRGEService } from "../services/scrapeService";

export const scrapeMilled = async (req: Request, res: Response) => {
  try {
    const { query, limit } = req.query;
    const data = await scrapeMilledService(String(query || "brand"), Number(limit) || 5);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const scrapeRGE = async (req: Request, res: Response) => {
  try {
    const { category, limit } = req.query;
    const data = await scrapeRGEService(String(category || "promotion"), Number(limit) || 5);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
