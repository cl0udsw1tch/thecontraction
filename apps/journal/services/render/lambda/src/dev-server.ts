import Fastify from 'fastify';
import { renderArticle } from './render.js';
import { writeRenderOutput } from './output.js';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok' }));

app.post('/', async (req, reply) => {
  const body = (req.body ?? {}) as { articleId?: string };
  const articleId = body.articleId;
  if (!articleId) {
    return reply.status(400).send({ error: 'articleId is required' });
  }

  // Match async fire-and-forget semantics as closely as practical for local dev.
  void renderArticle(articleId, {
    writeOutput: async (_id, html) => {
      return await writeRenderOutput(articleId, html);
    },
  }).catch((err) => {
    req.log.error({ err, articleId }, 'render failed');
  });

  return reply.status(202).send({ status: 'accepted', articleId });
});

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? '0.0.0.0';

app.listen({ port, host }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
