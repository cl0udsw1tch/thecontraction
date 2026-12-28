import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { env } from './env.js';
import { s3Client } from './aws.js';

export async function writeRenderOutput(articleId: string, html: string): Promise<string> {
  if (env.JOURNAL_RENDER_OUTPUT_DIR) {
    // Same layout as the bucket: articles/<id>.html
    const dir = path.resolve(env.JOURNAL_RENDER_OUTPUT_DIR, 'articles');
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${articleId}.html`);
    await writeFile(file, html, 'utf8');
    return `file://${file}`;
  }
  return await s3Client.send(articleId, html);
}
