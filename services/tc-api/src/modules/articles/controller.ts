import * as s from './schema.js';
import { articlesService } from './service.js';
import { requireAuth } from '../auth/guard.js';
import type * as t from './schema.js';
import type { ArticleParamsSchemaT } from './schema.js';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

export const articlesController: FastifyPluginAsyncZod = async function(app) {
    app.addHook('preHandler', requireAuth); // attaches userId to req, making it guarded

    app.post('/', {
        schema: {
            body: s.createArticleArgsSchema,
            response: {
                201: s.createArticleResponseSchema,
                409: s.errorMessageSchema,
            },
        },
    }, async (req, res) => {
        const userId = req.userId!;
        const articleResponse = await articlesService.createArticle(userId, req.body);
        if (!articleResponse.isSuccess) {
            return res.status(409).send({ error: articleResponse.error!.message });
        }
        return res.status(201).send(articleResponse.data!);

    });

    app.get('/', {
        schema: {
            response: {
                200: s.articleIdsSchema,
                default: s.errorMessageSchema
            },
        },
    }, async (req, reply) => {

        const userId = req.userId!;
        const { data: articles, isSuccess, error } = await articlesService.getAllUserCreatedArticleIds(userId);

        if (isSuccess) {
            return reply.status(200).send(articles!);
        }
        return reply.status(error!.statusCode).send({ error: error!.message });

    });

    app.get('/:articleId', {
        schema: {
            params: s.articleParamsSchema,
            response: {
                200: s.articleSchema,
                default: s.errorMessageSchema
            },
        },
    }, async (req, reply) => {

        let { data: article, isSuccess, error } = await articlesService.getArticleObjectById(req.params.articleId);

        if (!isSuccess) {
            return reply.status(error!.statusCode).send({ error: error!.message });
        }
        if (article!.userId !== req.userId) {
            return reply.status(401).send({ error: 'Unauthorized' });
        }
        return reply.status(200).send(article!);
    });

    app.put('/:articleId', {
        schema: {
            params: s.articleParamsSchema,
            body: s.updateArticleArgsSchema,
            response: {
                200: z.string(),
                default: s.errorMessageSchema

            },
        },
    }, async (req, reply) => {
        let { data: article, isSuccess, error } = await articlesService.getArticleObjectById(req.params.articleId);
        if (!isSuccess) {
            return reply.status(error!.statusCode).send({ error: error!.message })
        }

        if (article!.userId !== req.userId) {
            return reply.status(401).send({ error: 'Unauthorized' });
        }
        let successMessage;
        ({ successMessage, isSuccess, error } = await articlesService.updateArticle(article!.articleId, req.body));

        if (!isSuccess) {
            return reply.status(error!.statusCode).send({ error: error!.message })
        }
        return reply.status(200).send(successMessage!);
    });

    app.delete('/:articleId', {
        schema: {
            params: s.articleParamsSchema,
            response: {
                204: z.string(),
                default: s.errorMessageSchema

            },
        },
    }, async (req, reply) => {
        let { data: article, isSuccess, error } = await articlesService.getArticleObjectById(req.params.articleId);
        if (!isSuccess) {
            return reply.status(error!.statusCode).send({ error: error!.message })
        }
        if (article!.userId !== req.userId) {
            return reply.status(401).send({ error: 'Unauthorized' });
        }

        let successMessage;
        ({ successMessage, isSuccess, error } = await articlesService.deleteArticle(article!.articleId));

        if (!isSuccess) {
            return reply.status(error!.statusCode).send({ error: error!.message })
        }
        return reply.status(204).send(successMessage!);
    });
    app.post('/:articleId/render', {
        schema: {
            params: s.articleParamsSchema,
            response: {
                202: z.string(),
                default: s.errorMessageSchema

            },
        },
    }, async (req, reply) => {
        let { data: article, isSuccess, error } = await articlesService.getArticleObjectById(req.params.articleId);
        if (!isSuccess) {
            return reply.status(error!.statusCode).send({ error: error!.message });
        }
        if (article!.userId !== req.userId) {
            return reply.status(401).send({ error: 'Unauthorized' });
        }
        if (article!.status === 'pending') {
            return reply.status(409).send({ error: 'Article is already pending' });
        }

        let successMessage;
        ({ successMessage, isSuccess, error } = await articlesService.render(article!.articleId));
        return reply.status(202).send(successMessage!);
    });

    app.post("/shared", {
        schema: {
            params: s.articleParamsSchema,
            body: s.articleSharedTokensSchema,
            response: {
                200: s.articleUrlsSchema,
                default: s.errorMessageSchema
            }
        }

    }, async (req, reply) => {

        let { isSuccess, data: articles, error } = await articlesService.getSharedArticleIds(req.body);

        if (!isSuccess) {
            return reply.status(error!.statusCode).send({ error: error!.message });
        }

        return reply.status(200).send(articles!);
    });
}

