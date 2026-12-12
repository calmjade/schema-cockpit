import cors from '@fastify/cors';
import Fastify from 'fastify';
import { initDatabase } from './db.js';
import { registerRoutes } from './routes.js';

const PORT = Number(process.env.PORT ?? 8092);
const HOST = process.env.HOST ?? '0.0.0.0';
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS || 'http://localhost:9022,http://127.0.0.1:9022,https://calmjade.cn'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

async function bootstrap() {
  await initDatabase();

  const app = Fastify({
    logger: {
      level: 'info',
    },
  });

  await app.register(cors, {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await registerRoutes(app);

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    const errObj = error as { statusCode?: number; message?: string };
    const statusCode = errObj.statusCode ?? 500;
    const safeMessage =
      statusCode >= 400 && statusCode < 500
        ? errObj.message || '请求参数错误'
        : '服务器内部错误，请稍后重试';
    reply.status(statusCode).send({
      error: safeMessage,
    });
  });

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port: PORT, host: HOST });
  console.log(`[schema-cockpit] Backend listening at http://localhost:${PORT}`);
}

bootstrap().catch((err) => {
  console.error('Failed to start schema-cockpit backend:', err);
  process.exit(1);
});
