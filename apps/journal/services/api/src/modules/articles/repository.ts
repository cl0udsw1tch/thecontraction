import { prisma } from '../../db/client.js';
import type { ArticleSchemaT, CreateArticleArgsSchemaT, UpdateArticleArgsSchemaT, ArticleStatusSchemaT } from './schema.js';
import { Prisma } from '../../generated/prisma/client.js'
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { readFile } from 'fs/promises';
import path from 'path';
import { env } from '../../env.js';
import { s3Client } from '../../lib/aws.js';
import { triggerRender } from '../../lib/render.js';


export class ArticleRepositoryError extends Error { }

class ArticleRenderError extends ArticleRepositoryError {
    statusCode: number
    name: string = "ArticleRenderError"
    constructor(msg: string, statusCode: number, name?: string) {
        super(msg)
        this.statusCode = statusCode
        this.name = name ?? this.name
    }
}

class ArticleHTMLRetrievalError extends ArticleRepositoryError {
    statusCode: number
    name: string = "ArticleHTMLRetrievalError"
    constructor(msg: string, statusCode: number, name?: string) {
        super(msg)
        this.statusCode = statusCode
        this.name = name ?? this.name
    }
}

class ArticleDBError extends ArticleRepositoryError {
    statusCode: number
    name: string = "ArticleDBError"
    constructor(msg: string, statusCode: number, name?: string) {
        super(msg)
        this.statusCode = statusCode
        this.name = name ?? this.name
    }
}

export const articlesRepository = {
    async create(article: { userId: string, data: CreateArticleArgsSchemaT }) {
        const userId = article.userId
        const data: Omit<Prisma.ArticleUncheckedCreateInput, 'userId'> = article.data
        const row = await prisma.article.create({ data: { ...data, userId } });
        const res: ArticleSchemaT = {
            ...row
        }
        return res
    },

    async findAllByUser(userId: string) {
        const row = await prisma.article.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
        const res = row.map((article) => article.articleId)
        return res
    },

    async findById(articleId: string) {
        const row = await prisma.article.findUnique({ where: { articleId } });
        if (!row) return null

        const res: ArticleSchemaT = {
            ...row
        }
        return res
    },

    async findByToken(token: string) {
        const row = await prisma.token.findUnique({ where: { token: token }, include: { articles: true } });
        const articleIds = row?.articles.map((article) => article.articleId)
        return articleIds
    },

    async findBySlug(slug: string) {
        const row = await prisma.article.findUnique({ where: { slug } });
        if (!row) return null
        const res: ArticleSchemaT = {
            ...row
        }
        return res
    },

    async update(article: { articleId: string, data: UpdateArticleArgsSchemaT }) {
        const articleId = article.articleId
        let data: Prisma.ArticleUpdateInput = {}
        data.articleId = articleId
        if (article.data.title) data.title = article.data.title
        if (article.data.slug) data.slug = article.data.slug
        if (article.data.texSource) data.texSource = article.data.texSource

        const row = await prisma.article.update({ where: { articleId }, data });
        const res: ArticleSchemaT = {
            ...row
        }
        return res
    },

    async delete(articleId: string) {
        const row = await prisma.article.delete({ where: { articleId } });
        const res: ArticleSchemaT = {
            ...row
        }
        return res
    },
    // repository.ts
    async setStatus(articleId: string, status: ArticleStatusSchemaT) {
        const row = await prisma.article.update({ where: { articleId }, data: { status } });
        const res: ArticleSchemaT = {
            ...row
        }
        return res
    },

    async render(articleId: string) {
        await triggerRender(articleId);
    },

    // Where journal-render writes, in the bucket and in the local folder
    renderedKey(articleId: string) {
        return `articles/${articleId}.html`
    },

    async getArticleHTMLStringFromS3(articleId: string): Promise<string> {
        const key = this.renderedKey(articleId)
        if (env.JOURNAL_RENDER_OUTPUT_DIR) {
            return readFile(path.join(env.JOURNAL_RENDER_OUTPUT_DIR, key), 'utf8')
        }
        const response = await s3Client.send(new GetObjectCommand({ Bucket: env.S3_BUCKET_NAME, Key: key }));
        if (!response.Body) throw new Error(`Empty object ${key}`)
        return response.Body.transformToString()
    },

    async getArticleS3Url(articleId: string): Promise<string> {
        return `https://${env.S3_BUCKET_NAME}.s3.amazonaws.com/${this.renderedKey(articleId)}`
    },

};
