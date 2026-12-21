import { createApp } from '../server/dist/app.js';
import { createRepository } from '../server/dist/db/createRepository.js';

let cachedAppPromise = null;

async function getApp() {
  if (!cachedAppPromise) {
    cachedAppPromise = createRepository()
      .then((repo) => createApp(repo))
      .catch((err) => {
        cachedAppPromise = null;
        throw err;
      });
  }
  return cachedAppPromise;
}

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
