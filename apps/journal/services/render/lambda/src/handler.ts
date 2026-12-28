/**
 * Supports both:
 * - direct async Lambda invoke payload: { articleId }
 * - Lambda Function URL / API Gateway HTTP event: body JSON containing { articleId }
 */

import { renderArticle } from './render.js';
import { writeRenderOutput } from './output.js';

type RenderEvent = {
  articleId?: string;
  body?: string | null;
  isBase64Encoded?: boolean;
  headers?: Record<string, string | undefined>;
};

function parseArticleId(event: RenderEvent | null | undefined): string {
  if (event?.articleId) return event.articleId;

  if (typeof event?.body === 'string') {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    const parsed = JSON.parse(raw) as { articleId?: string };
    if (parsed.articleId) return parsed.articleId;
  }

  throw new Error('articleId is required');
}

export const lambdaHandler = async (event: RenderEvent) => {
  const articleId = parseArticleId(event);

  await renderArticle(articleId, {
    writeOutput: async (_id, html) => {
      return await writeRenderOutput(articleId, html);
    },
  });

  // For Function URL sync calls this is returned; async Event invocations ignore the response.
  return {
    statusCode: 202,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'accepted', articleId }),
  };
};
