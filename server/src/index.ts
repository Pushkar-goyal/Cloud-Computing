import { createApp } from './app.js';
import { env } from './config/env.js';
import { createRepository } from './db/createRepository.js';

async function bootstrap() {
  const repo = await createRepository();
  const app = createApp(repo);

  const server = app.listen(env.PORT, () => {
    console.info(
      `[CloudWise API] Running on http://localhost:${env.PORT} (storage: ${repo.backendName})`
    );
  });

  const shutdown = async () => {
    server.close(async () => {
      await repo.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[CloudWise Fatal Startup Error]', err);
  process.exit(1);
});
