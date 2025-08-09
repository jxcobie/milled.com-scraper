import { Router } from "express";
import scrapeRoutes from "./scrape";
import puppeteerRoutes from "./puppeteer";

const router = Router();

router.use("/scrape", scrapeRoutes);
router.use("/puppeteer", puppeteerRoutes);

export default router;