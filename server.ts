import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { connectDatabase } from './backend/config/db.js';
import { errorHandler } from './backend/middleware/errorHandler.js';
import { sanitizeRequest } from './backend/middleware/sanitize.js';
import adminRoutes from './backend/routes/adminRoutes.js';
import authRoutes from './backend/routes/authRoutes.js';
import cartRoutes from './backend/routes/cartRoutes.js';
import categoryRoutes from './backend/routes/categoryRoutes.js';
import miscRoutes from './backend/routes/miscRoutes.js';
import orderRoutes from './backend/routes/orderRoutes.js';
import productRoutes from './backend/routes/productRoutes.js';
import wishlistRoutes from './backend/routes/wishlistRoutes.js';
import { repository } from './backend/services/repository.js';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const { mode } = await connectDatabase();
  await repository.ensureSeeded();
  console.log(`[ShopHere] Database mode: ${mode}`);

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set<string>();
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        try {
          const parsed = new URL(origin);
          if (
            parsed.hostname === 'localhost' ||
            parsed.hostname === '127.0.0.1' ||
            parsed.hostname.endsWith('.run.app')
          ) {
            return callback(null, true);
          }
        } catch {
          return callback(new Error('Invalid origin'));
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeRequest);

  // Serve favicon cleanly so browsers never log a 404 on /favicon.ico
  app.get('/favicon.ico', (_req, res) => {
    const svgIcon = path.resolve(process.cwd(), 'public', 'favicon.svg');
    if (fs.existsSync(svgIcon)) {
      res.type('image/svg+xml').sendFile(svgIcon);
      return;
    }
    res.status(204).end();
  });

  // Serve uploaded product images safely with path confinement
  const uploadsDir = path.resolve(process.cwd(), 'backend', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    const resolved = path.resolve(uploadsDir, filename);
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ message: 'File not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', miscRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: mode });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API endpoint not found.' });
  });

  app.use(errorHandler);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ShopHere] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ShopHere server:', err);
  process.exit(1);
});
