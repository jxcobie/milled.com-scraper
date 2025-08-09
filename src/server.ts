import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config';
import routes from './routes';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('combined')); // Add request logging

// Add request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  console.log('Query params:', req.query);
  console.log('Headers:', req.headers);
  next();
});

// Use the main routes
app.use('/api', routes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    port: config.port
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Email Scraper API is running',
    endpoints: {
      health: '/health',
      scrape: {
        milled: '/api/scrape/milled?query=brand&limit=5 (Axios - No Chrome needed)',
        rge: '/api/scrape/rge?category=brand&limit=5 (Axios - No Chrome needed)'
      },
      puppeteer: {
        milled: '/api/puppeteer/milled?query=brand&limit=5 (Requires Chrome)',
        rge: '/api/puppeteer/rge?category=brand&limit=5 (Requires Chrome)'
      }
    },
    note: 'If Puppeteer fails, use the /api/scrape/* endpoints instead'
  });
});

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Global error handler caught:', err);
  console.error('Stack trace:', err.stack);
  res.status(500).json({
    success: false,
    error: err.message,
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  });
});

// 404 handler
app.use((req, res) => {
  console.log(`404 - Route not found: ${req.method} ${req.url}`);
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.url,
    method: req.method,
    availableRoutes: [
      'GET /health',
      'GET /api/scrape/milled',
      'GET /api/scrape/rge',
      'GET /api/puppeteer/milled',
      'GET /api/puppeteer/rge'
    ]
  });
});

const PORT = config.port || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Scraper server running at http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📧 Milled scraper (brand page): http://localhost:${PORT}/api/scrape/milled?query=nike&limit=5`);
  console.log(`📧 RGE scraper (category): http://localhost:${PORT}/api/scrape/rge?category=nike&limit=5`);
  console.log(`🤖 Puppeteer Milled (brand page): http://localhost:${PORT}/api/puppeteer/milled?query=nike&limit=5`);
  console.log(`🤖 Puppeteer RGE (category): http://localhost:${PORT}/api/puppeteer/rge?category=nike&limit=5`);
  console.log(`\n📝 Note: Milled URLs use brand pages (e.g., milled.com/nike)`);
  console.log(`📝 Note: RGE URLs use category pages (e.g., reallygoodemails.com/emails/nike)`);
});