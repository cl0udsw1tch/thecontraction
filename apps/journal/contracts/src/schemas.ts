import { z } from 'zod';

// Auth
export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const loginSchema = signupSchema;
export const authResponseSchema = z.object({ token: z.string() });
export const errorResponseSchema = z.object({ error: z.string() });

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

// Articles
export const articleSchema = z.object({
  articleId: z.uuid(),
  userId: z.uuid(),
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  texSource: z.string().min(1),
  status: z.enum(['source', 'pending', 'rendered', 'failed']),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export const articleListSchema = z.array(articleSchema);
export const articleParamsSchema = z.object({
  articleId: articleSchema.shape.articleId,
});
export const createArticleArgsSchema = z.object({
  title: articleSchema.shape.title,
  slug: articleSchema.shape.slug,
  texSource: articleSchema.shape.texSource,
});
export const createArticleResponseSchema = z.object({
  articleId: articleSchema.shape.articleId,
  status: articleSchema.shape.status,
  createdAt: articleSchema.shape.createdAt,
  updatedAt: articleSchema.shape.updatedAt,
});
export const updateArticleArgsSchema = createArticleArgsSchema.partial();
export const rerenderResponseSchema = z.object({
  status: z.literal('pending'),
});
export const errorMessageSchema = z.object({ error: z.string() });
export const articleSharedTokensSchema = z.array(z.uuid());
export const articleIdsSchema = z.array(articleSchema.shape.articleId);
export const articleUrlsSchema = z.array(z.string());

export type ArticleSchemaT = z.infer<typeof articleSchema>;
export type ArticleListSchemaT = z.infer<typeof articleListSchema>;
export type ArticleStatusSchemaT = z.infer<typeof articleSchema.shape.status>;
export type ArticleParamsSchemaT = z.infer<typeof articleParamsSchema>;
export type RerenderResponseSchemaT = z.infer<typeof rerenderResponseSchema>;
export type ErrorMessageSchemaT = z.infer<typeof errorMessageSchema>;
export type CreateArticleArgsSchemaT = z.infer<typeof createArticleArgsSchema>;
export type UpdateArticleArgsSchemaT = z.infer<typeof updateArticleArgsSchema>;
export type ArticleSharedTokensSchemaT = z.infer<typeof articleSharedTokensSchema>;
export type ArticleUrlsSchemaT = z.infer<typeof articleUrlsSchema>;
export type ArticleIdsSchemaT = z.infer<typeof articleIdsSchema>;

z.globalRegistry.add(signupSchema, { id: 'Signup' });
z.globalRegistry.add(loginSchema, { id: 'Login' });
z.globalRegistry.add(authResponseSchema, { id: 'AuthResponse' });
z.globalRegistry.add(errorResponseSchema, { id: 'ErrorResponse' });

z.globalRegistry.add(articleSchema, { id: 'Article' });
z.globalRegistry.add(articleListSchema, { id: 'ArticleList' });
z.globalRegistry.add(articleSchema.shape.status, { id: 'ArticleStatus' });
z.globalRegistry.add(createArticleArgsSchema, { id: 'CreateArticleArgs' });
z.globalRegistry.add(updateArticleArgsSchema, { id: 'UpdateArticleArgs' });
z.globalRegistry.add(rerenderResponseSchema, { id: 'RerenderResponse' });
z.globalRegistry.add(errorMessageSchema, { id: 'ErrorMessage' });
z.globalRegistry.add(articleSharedTokensSchema, { id: 'ArticleSharedTokens' });
z.globalRegistry.add(articleUrlsSchema, { id: 'ArticleUrls' });
z.globalRegistry.add(articleIdsSchema, { id: 'ArticleIds' });
