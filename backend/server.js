import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Import routers
import authRouter from './routes/auth.js';
import itemsRouter from './routes/items.js';
import matchesRouter from './routes/matches.js';
import chatRouter from './routes/chat.js';
import claimsRouter from './routes/claims.js';
import orgsRouter from './routes/orgs.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

// Parsing middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure uploads folder structure exists
const uploadsPath = path.join(__dirname, 'uploads', 'items');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}

// Serve uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Link API Routers
app.use('/api/auth', authRouter);
app.use('/api/items', itemsRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/chat', chatRouter);
app.use('/api/claims', claimsRouter);
app.use('/api/orgs', orgsRouter);

// Fallback error handler
app.use((err, req, res, next) => {
  console.error('Express Server Error:', err.stack);
  res.status(500).json({ message: 'Internal Server Error', error: err.message });
});

// Start Express server
app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`SmartFind 360 backend running on port ${PORT}`);
  console.log(`Local uploads served at http://localhost:${PORT}/uploads`);
  console.log(`=========================================`);
});
