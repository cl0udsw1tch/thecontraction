import { Client } from 'pg';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { env } from './env.js'

const s3 = new S3Client({
  region: env.AWS_REGION || 'us-east-1',
  ...(env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
    ? {
        credentials: {
          accessKeyId: env.AWS_ACCESS_KEY_ID,
          secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
          ...(env.AWS_SESSION_TOKEN ? { sessionToken: env.AWS_SESSION_TOKEN } : {}),
        },
      }
    : {}),
});

export const s3Client = {
  client: s3,
  send: async function (id: string, html: string) {
    if (!env.JOURNAL_RENDER_OUTPUT_S3_NAME) {
      throw new Error('JOURNAL_RENDER_OUTPUT_S3_NAME is required for S3 output');
    }
    const key = `articles/${id}.html`;
    await s3.send(new PutObjectCommand({
      Bucket: env.JOURNAL_RENDER_OUTPUT_S3_NAME,
      Key: key,
      Body: html,
      ContentType: 'text/html',
    }));
    return `https://${env.JOURNAL_RENDER_OUTPUT_S3_NAME}.s3.amazonaws.com/${key}`;
  }
}

export class dbClient {
  client = new Client({ "connectionString": env.DATABASE_URL });

  async connect() {
    await this.client.connect();
  }

  async end() {
    await this.client.end();
  }

  async getTexSource(articleId: string) {
    const { rows } = await this.client.query(
      'SELECT "texSource" FROM "Article" WHERE "articleId" = $1',
      [articleId]
    );
    if (rows.length === 0) throw new Error(`Article ${articleId} not found`);

    return rows[0].texSource
  }

  async updateArticleAfterRenderSuccess(articleId: string, url: string) {
    await this.client.query(
      'UPDATE "Article" SET status = $1, "s3Url" = $2, "updatedAt" = now() WHERE "articleId" = $3',
      ['rendered', url, articleId]
    );
  }

  async updateArticleAfterRenderFailure(articleId: string) {
    await this.client.query('UPDATE "Article" SET status = $1 WHERE "articleId" = $2', ['failed', articleId]);
  }
}
