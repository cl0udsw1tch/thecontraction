import { ArticleRepositoryError, articlesRepository } from './repository.js';
import type * as t from './schema.js';
import { env } from '../../env.js';



class ArticleServiceError extends Error {

    statusCode: number
    constructor(message: string, statusCode: number) {
        super("[ArticleServiceError] " + message);
        this.name = 'ArticleServiceError';
        this.statusCode = statusCode;
    }
}

class ArticleServiceResponse<T> {
    public readonly isSuccess: boolean;
    public readonly successMessage: string | null;
    public readonly error: ArticleServiceError | null;
    public readonly data: T;

    private constructor({ isSuccess, error = null, data, successMessage = null }: { isSuccess: boolean, error: ArticleServiceError | null, data: T, successMessage: string | null }) {
        this.isSuccess = isSuccess;
        this.error = error;
        this.data = data;
        this.successMessage = successMessage
    }

    // Used for methods that return data
    public static success<T = void>(successMessage: string, data?: T): ArticleServiceResponse<T> | ArticleServiceResponse<void> {
        if (!data) {
            return new ArticleServiceResponse<void>({ isSuccess: true, data: undefined, successMessage, error: null });
        }
        return new ArticleServiceResponse<T>({ isSuccess: true, data: data, successMessage, error: null });
    }


    public static failure(message: string, statusCode: number): ArticleServiceResponse<void> {
        return new ArticleServiceResponse<void>({ isSuccess: false, successMessage: null, data: undefined, error: new ArticleServiceError(message, statusCode) });
    }
}

export const articlesService = {

    async createArticle(userId: string, input: t.CreateArticleArgsSchemaT) {
        let article;
        try {
            const existing = await articlesRepository.findBySlug(input.slug);
            if (existing) {
                const err = new ArticleServiceError('Slug already in use', 409);
                throw err;
            }
            article = await articlesRepository.create({ userId, data: input });
            this.triggerRender(article.articleId);
        } catch (err) {
            return ArticleServiceResponse.failure("Error creating article, " + (err as Error).message, 500)
        }
        const { articleId, status, createdAt, updatedAt } = article
        return ArticleServiceResponse.success("Article created successfully", { articleId, status, createdAt, updatedAt });
    },

    async updateArticle(articleId: string, input: t.UpdateArticleArgsSchemaT) {
        try {
            const article = await articlesRepository.update({ articleId, data: input });
            if (!article) {
                const err = new ArticleServiceError('Article not found', 404);
                throw err;
            }
            this.triggerRender(article.articleId);
        } catch (err) {
            return ArticleServiceResponse.failure("Error updating article", 409)
        }
        return ArticleServiceResponse.success("Article updated successfully");
    },

    async render(id: string) {
        try {
            await articlesRepository.setStatus(id, 'pending');
            this.triggerRender(id);
        } catch (err) {
            return ArticleServiceResponse.failure("Error rerendering article", 409)
        }
        return ArticleServiceResponse.success("Article rerendered successfully");
    },

    async getSharedArticleIds(readTokens: t.ArticleSharedTokensSchemaT) {
        let articles: t.ArticleIdsSchemaT = []
        try {
            for (const token of readTokens) {
                const articleIds = await articlesRepository.findByToken(token)
                if (articleIds) {
                    articles = [...articles, ...articleIds]
                }
            }
        } catch (err) {
            return ArticleServiceResponse.failure("Error getting shared articles", 409)
        }
        return ArticleServiceResponse.success("Shared articles retrieved successfully", articles)
    },

    async getAllUserCreatedArticleIds(userId: string) {
        let articles: t.ArticleIdsSchemaT = []
        try {
            articles = await articlesRepository.findAllByUser(userId)
        } catch (err) {
            return ArticleServiceResponse.failure("Error getting user articles", 409)
        }
        return ArticleServiceResponse.success("User articles retrieved successfully", articles)
    },

    async getArticleObjectById(articleId: string) {
        let article;
        try {
            article = await articlesRepository.findById(articleId)
            if (!article) {
                const err = new ArticleServiceError('Article not found', 404);
                throw err;
            }
        } catch (err) {
            return ArticleServiceResponse.failure("Error getting article", 409)
        }
        return ArticleServiceResponse.success("Article retrieved successfully", article)
    },

    async deleteArticle(articleId: string) {
        try {
            await articlesRepository.delete(articleId)
        } catch (err) {
            return ArticleServiceResponse.failure("Error deleting article", 409)
        }
        return ArticleServiceResponse.success("Article deleted successfully")
    },
    // Fire and forget: the render outlives the HTTP response, so failures are
    // recorded on the article instead of being returned to the caller.
    triggerRender(articleId: string) {
        articlesRepository.render(articleId).catch(async (err) => {
            console.error(`Render failed for article ${articleId}:`, err);
            try {
                await articlesRepository.setStatus(articleId, 'failed');
            } catch (statusErr) {
                console.error(`Could not mark article ${articleId} as failed:`, statusErr);
            }
        });
    },

    async getRenderedArticleHTMLString(articleId: string) {
        let htmlstr = ""
        try {
            htmlstr = await articlesRepository.getArticleHTMLStringFromS3(articleId)
        } catch (err) {
            return ArticleServiceResponse.failure("Error getting rendered article", 409)
        }
        return ArticleServiceResponse.success(htmlstr)
    },

    async getArticleUrl(articleId: string) {
        let url = ""
        try {
            url = await articlesRepository.getArticleS3Url(articleId)
        } catch (err) {
            return ArticleServiceResponse.failure("Error getting rendered article", 409)
        }
        return ArticleServiceResponse.success(url)

    }
};


