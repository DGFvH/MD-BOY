// The same browser tests, run against the live site (https://hashlite.io, or LIVE_URL)
// instead of a local build. Use after a deploy: npm run test:live
import base from './playwright.config.js';

const LIVE_URL = process.env.LIVE_URL || 'https://hashlite.io';
process.env.LIVE_URL = LIVE_URL;

export default {
  ...base,
  timeout: 90_000,
  expect: { timeout: 20_000 }, // real network, and a proxy in some sandboxes
  use: { ...base.use, baseURL: LIVE_URL },
  webServer: undefined,
};
