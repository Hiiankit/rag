import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';
import { chatHandler, ingestHandler, historyHandler, resetHandler, keyCheckHandler } from '../services/rag.js';

const router = Router();

router.get('/health', getHealth);

router.get('/key-check', keyCheckHandler);
router.post('/ingest', ingestHandler);
router.post('/chat', chatHandler);
router.get('/history/:sessionId', historyHandler);
router.delete('/reset/:sessionId', resetHandler);

export default router;


