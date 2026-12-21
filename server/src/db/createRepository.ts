import { env } from '../config/env.js';
import { JsonStoreRepository } from './jsonStore.js';
import { MongoStoreRepository } from './mongoStore.js';
import type { CloudWiseRepository } from './repository.js';

export async function createRepository(): Promise<CloudWiseRepository> {
  if (env.STORAGE_MODE === 'mongo') {
    if (!env.MONGODB_URI) {
      throw new Error('STORAGE_MODE=mongo requires MONGODB_URI to be configured.');
    }
    const mongo = new MongoStoreRepository(env.MONGODB_URI);
    await mongo.init();
    return mongo;
  }

  if (env.STORAGE_MODE === 'auto' && env.MONGODB_URI) {
    try {
      const mongo = new MongoStoreRepository(env.MONGODB_URI);
      await mongo.init();
      console.info('[CloudWise DB] Connected to MongoDB.');
      return mongo;
    } catch (error) {
      console.warn(
        '[CloudWise DB] MongoDB connection unavailable, falling back to local JSON store:',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  const jsonStore = new JsonStoreRepository(env.JSON_DB_PATH);
  await jsonStore.init();
  console.info(`[CloudWise DB] Using local JSON store at ${env.JSON_DB_PATH}`);
  return jsonStore;
}
