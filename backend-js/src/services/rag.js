import axios from 'axios';
import Parser from 'rss-parser';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from 'redis';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const parser = new Parser();

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

export const redisClient = createClient({ url: env.REDIS_URL });
redisClient.on('error', (err) => logger.error({ err }, 'Redis client error'));

// In-memory store
let documents = [];
let embeddings = [];
let dim = 0;

async function getJinaEmbeddings(texts) {
  const res = await axios.post(
    'https://api.jina.ai/v1/embeddings',
    { model: 'jina-embeddings-v2-base-en', input: texts },
    { headers: { Authorization: `Bearer ${env.JINA_API_KEY}` } },
  );
  return res.data.data.map((d) => d.embedding);
}

const RSS_URL = 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml';

async function fetchArticles() {
  try {
    const feed = await parser.parseURL(RSS_URL);
    return feed.items.slice(0, 50).map((item) => ({
      title: item.title,
      link: item.link,
      content: item.contentSnippet || item.content || '',
    }));
  } catch (err) {
    logger.warn({ err: err?.message }, 'RSS fetch failed, using fallback');
    return [
      { title: 'Sample Article 1', content: 'This is a fallback article.' },
      { title: 'Sample Article 2', content: 'Another offline article.' },
    ];
  }
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    const av = a[i];
    const bv = b[i];
    dot += av * bv;
    na += av * av;
    nb += bv * bv;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb) || 1;
  return dot / denom;
}

function topKSimilar(queryVec, k) {
  const scores = embeddings.map((vec, idx) => ({ idx, score: cosineSimilarity(queryVec, vec) }));
  scores.sort((x, y) => y.score - x.score);
  return scores.slice(0, k).map((s) => s.idx);
}

export async function autoIngestArticles() {
  const articles = await fetchArticles();
  const texts = articles.map((a) => `${a.title}. ${a.content}`);
  const vectors = await getJinaEmbeddings(texts);

  if (!vectors || vectors.length === 0) {
    logger.warn('No vectors returned from embeddings; skipping ingest');
    return;
  }

  dim = vectors[0].length;
  if (!dim || !Number.isInteger(dim)) {
    throw new Error('Invalid embedding dimension from provider');
  }

  documents.push(...texts);
  embeddings.push(...vectors);
  logger.info({ count: texts.length }, 'Indexed news articles into in-memory store');
}

export async function initServices() {
  await redisClient.connect();
  logger.info('Connected to Redis');
}

export function keyCheckHandler(req, res) {
  res.json({
    gemini: env.GEMINI_API_KEY ? 'Key Loaded' : 'No Gemini Key',
    jina: env.JINA_API_KEY ? 'Key Loaded' : 'No Jina Key',
  });
}

export async function ingestHandler(req, res) {
  try {
    const { docs } = req.body;
    if (!docs || docs.length === 0) {
      return res.status(400).json({ error: 'No documents provided' });
    }

    const vectors = await getJinaEmbeddings(docs);
    if (!dim) dim = vectors[0].length;

    documents.push(...docs);
    embeddings.push(...vectors);

    res.json({ message: `Ingested ${docs.length} documents` });
  } catch (err) {
    logger.error({ err }, 'Ingest error');
    res.status(500).json({ error: 'Failed to ingest documents' });
  }
}

export async function chatHandler(req, res) {
  const { sessionId, query } = req.body;
  if (!sessionId || !query) {
    return res.status(400).json({ error: 'sessionId and query are required' });
  }

  try {
    const queryVecs = await getJinaEmbeddings([query]);
    const queryVec = queryVecs[0];

    let context = '';
    if (embeddings.length > 0 && documents.length > 0) {
      const k = 3;
      const idxs = topKSimilar(queryVec, k);
      context = idxs.map((i) => documents[i]).join('\n\n');
    }

    const prompt = context
      ? `Use the following context to answer the question:\n\n${context}\n\nQuestion: ${query}`
      : `Answer the question directly:\n\n${query}. If the ${query} is not related to the ${context}, then strictly return response as N/A.`;

    const geminiRes = await model.generateContent(prompt);
    const botResponse = geminiRes.response.text();

    const message = { user: query, bot: botResponse };
    await redisClient.rPush(sessionId, JSON.stringify(message));

    res.json({ sessionId, query, response: botResponse });
  } catch (err) {
    logger.error({ err }, 'Chat error');
    res.status(500).json({ error: 'Failed to generate answer' });
  }
}

export async function historyHandler(req, res) {
  try {
    const history = await redisClient.lRange(req.params.sessionId, 0, -1);
    res.json({
      sessionId: req.params.sessionId,
      history: history.map((msg) => JSON.parse(msg)),
    });
  } catch (err) {
    logger.error({ err }, 'History error');
    res.status(500).json({ error: 'Failed to fetch history' });
  }
}

export async function resetHandler(req, res) {
  try {
    await redisClient.del(req.params.sessionId);
    res.json({ message: `Session ${req.params.sessionId} cleared` });
  } catch (err) {
    logger.error({ err }, 'Reset error');
    res.status(500).json({ error: 'Failed to reset session' });
  }
}

