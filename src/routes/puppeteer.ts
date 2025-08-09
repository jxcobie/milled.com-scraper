import { Router } from "express";
import { scrapePuppeteerMilled, scrapePuppeteerRGE } from "../controllers/puppeteerController";

const router = Router();

router.get("/milled", scrapePuppeteerMilled);
router.get("/rge", scrapePuppeteerRGE);

export default router;