import { makeApi, Zodios, type ZodiosOptions } from "@zodios/core";
import { z } from "zod";

const LoginInput = z
  .object({
    email: z
      .string()
      .regex(
        /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/
      )
      .email(),
    password: z.string().min(8),
  })
  .passthrough();
const AuthResponse = z.object({ token: z.string() });
const ErrorResponse = z.object({ error: z.string() });
const CreateArticleArgsInput = z
  .object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    texSource: z.string().min(1),
  })
  .passthrough();
const ArticleStatus = z.enum(["source", "pending", "rendered", "failed"]);
const ErrorMessage = z.object({ error: z.string() });
const ArticleIds = z.array(
  z
    .string()
    .regex(
      /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
    )
    .uuid()
);
const articleId = z
  .string()
  .regex(
    /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
  )
  .uuid();
const Article = z.object({
  articleId: z
    .string()
    .regex(
      /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
    )
    .uuid(),
  userId: z
    .string()
    .regex(
      /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
    )
    .uuid(),
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  texSource: z.string().min(1),
  status: ArticleStatus,
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});
const UpdateArticleArgsInput = z
  .object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    texSource: z.string().min(1),
  })
  .partial()
  .passthrough();
const ArticleSharedTokensInput = z.array(
  z
    .string()
    .regex(
      /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
    )
    .uuid()
);
const ArticleUrls = z.array(z.string());
const SignupInput = z
  .object({
    email: z
      .string()
      .regex(
        /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/
      )
      .email(),
    password: z.string().min(8),
  })
  .passthrough();
const AuthResponseInput = z.object({ token: z.string() }).passthrough();
const ErrorResponseInput = z.object({ error: z.string() }).passthrough();
const ArticleStatusInput = z.enum(["source", "pending", "rendered", "failed"]);
const ArticleInput = z
  .object({
    articleId: z
      .string()
      .regex(
        /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
      )
      .uuid(),
    userId: z
      .string()
      .regex(
        /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
      )
      .uuid(),
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    texSource: z.string().min(1),
    status: ArticleStatusInput,
    createdAt: z.unknown(),
    updatedAt: z.unknown(),
  })
  .passthrough();
const ArticleListInput = z.array(ArticleInput);
const RerenderResponseInput = z
  .object({ status: z.literal("pending") })
  .passthrough();
const ErrorMessageInput = z.object({ error: z.string() }).passthrough();
const ArticleUrlsInput = z.array(z.string());
const ArticleIdsInput = z.array(
  z
    .string()
    .regex(
      /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
    )
    .uuid()
);
const Signup = z.object({
  email: z
    .string()
    .regex(
      /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/
    )
    .email(),
  password: z.string().min(8),
});
const Login = z.object({
  email: z
    .string()
    .regex(
      /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/
    )
    .email(),
  password: z.string().min(8),
});
const ArticleList = z.array(Article);
const CreateArticleArgs = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  texSource: z.string().min(1),
});
const UpdateArticleArgs = z
  .object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    texSource: z.string().min(1),
  })
  .partial();
const RerenderResponse = z.object({ status: z.literal("pending") });
const ArticleSharedTokens = z.array(
  z
    .string()
    .regex(
      /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
    )
    .uuid()
);

export const schemas = {
  LoginInput,
  AuthResponse,
  ErrorResponse,
  CreateArticleArgsInput,
  ArticleStatus,
  ErrorMessage,
  ArticleIds,
  articleId,
  Article,
  UpdateArticleArgsInput,
  ArticleSharedTokensInput,
  ArticleUrls,
  SignupInput,
  AuthResponseInput,
  ErrorResponseInput,
  ArticleStatusInput,
  ArticleInput,
  ArticleListInput,
  RerenderResponseInput,
  ErrorMessageInput,
  ArticleUrlsInput,
  ArticleIdsInput,
  Signup,
  Login,
  ArticleList,
  CreateArticleArgs,
  UpdateArticleArgs,
  RerenderResponse,
  ArticleSharedTokens,
};

const endpoints = makeApi([
  {
    method: "post",
    path: "/articles/",
    alias: "postArticles",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: CreateArticleArgsInput,
      },
    ],
    response: z.object({
      articleId: z
        .string()
        .regex(
          /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/
        )
        .uuid(),
      status: ArticleStatus,
      createdAt: z.string().datetime({ offset: true }),
      updatedAt: z.string().datetime({ offset: true }),
    }),
    errors: [
      {
        status: 409,
        description: `Default Response`,
        schema: ErrorMessage,
      },
    ],
  },
  {
    method: "get",
    path: "/articles/",
    alias: "getArticles",
    requestFormat: "json",
    response: ArticleIds,
  },
  {
    method: "get",
    path: "/articles/:articleId",
    alias: "getArticlesArticleId",
    requestFormat: "json",
    parameters: [
      {
        name: "articleId",
        type: "Path",
        schema: articleId,
      },
    ],
    response: Article,
  },
  {
    method: "put",
    path: "/articles/:articleId",
    alias: "putArticlesArticleId",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: UpdateArticleArgsInput,
      },
      {
        name: "articleId",
        type: "Path",
        schema: articleId,
      },
    ],
    response: z.string(),
  },
  {
    method: "delete",
    path: "/articles/:articleId",
    alias: "deleteArticlesArticleId",
    requestFormat: "json",
    parameters: [
      {
        name: "articleId",
        type: "Path",
        schema: articleId,
      },
    ],
    response: z.string(),
  },
  {
    method: "post",
    path: "/articles/:articleId/render",
    alias: "postArticlesArticleIdrender",
    requestFormat: "json",
    parameters: [
      {
        name: "articleId",
        type: "Path",
        schema: articleId,
      },
    ],
    response: z.string(),
  },
  {
    method: "post",
    path: "/articles/shared",
    alias: "postArticlesshared",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: ArticleSharedTokensInput,
      },
      {
        name: "articleId",
        type: "Path",
        schema: articleId,
      },
    ],
    response: ArticleUrls,
  },
  {
    method: "post",
    path: "/auth/login",
    alias: "postAuthlogin",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: LoginInput,
      },
    ],
    response: AuthResponse,
    errors: [
      {
        status: 401,
        description: `Default Response`,
        schema: ErrorResponse,
      },
    ],
  },
  {
    method: "post",
    path: "/auth/signup",
    alias: "postAuthsignup",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: LoginInput,
      },
    ],
    response: AuthResponse,
    errors: [
      {
        status: 409,
        description: `Default Response`,
        schema: ErrorResponse,
      },
    ],
  },
]);

export const api = new Zodios(endpoints);

export function createApiClient(baseUrl: string, options?: ZodiosOptions) {
  return new Zodios(baseUrl, endpoints, options);
}
