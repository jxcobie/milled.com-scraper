import { Router } from "express";
import { scrapeMilled, scrapeRGE } from "../controllers/scrapeController";

const router = Router();
router.get("/milled", scrapeMilled);
router.get("/rge", scrapeRGE);

export default router;
