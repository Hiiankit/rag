import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import router from './routes/index.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(env.CORS_ORIGIN ? cors({ origin: env.CORS_ORIGIN, credentials: true }) : cors());
app.use(morgan('dev'));

app.use('/', router);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;


