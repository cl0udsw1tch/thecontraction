import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';

// Minimal env so schema/build can load without real secrets/services.
process.env.NODE_ENV ??= 'development';
process.env.AWS_REGION ??= 'us-east-1';
process.env.S3_BUCKET_NAME ??= 'tc-render-output-dev';
process.env.JWT_SECRET ??= 'export-openapi';
process.env.DATABASE_URL ??= 'postgresql://tc:tc@localhost:5432/tc_dev';
process.env.TC_API_PORT ??= '3001';
process.env.TC_RENDER_ENDPOINT ??= 'http://localhost:4000/';

const { buildApp } = await import('../src/server.js');

async function main() {
  const app = buildApp();
  await app.ready();
  const spec = app.swagger();
  const out = path.resolve(process.cwd(), '../../openapi-contracts/openapi.json');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(spec, null, 2));
  console.log(`Wrote ${out}`);
  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
