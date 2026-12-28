import { authController } from './modules/auth/controller.js';
import { articlesController } from './modules/articles/controller.js';
import { env } from './env.js';
import { registry, z } from 'zod'
import Fastify from 'fastify'
import {
    serializerCompiler,
    validatorCompiler,
    jsonSchemaTransform,
    jsonSchemaTransformObject,
    type ZodTypeProvider
} from 'fastify-type-provider-zod'

import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import { articleSchema } from './modules/articles/schema.js';

export function buildApp() {
    const app = Fastify({
        logger: process.env.NODE_ENV === 'development'
            ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
            : true,
    })
    app.setValidatorCompiler(validatorCompiler)
    app.setSerializerCompiler(serializerCompiler)

    app.get('/health', async () => ({ status: 'ok' }))


    app.register(swagger, {
        openapi: {
            info: { title: 'journal-api', version: '0.1.0' },
        },
        transform: jsonSchemaTransform,
        transformObject: jsonSchemaTransformObject,
    })

    app.register(swaggerUi, {
        routePrefix: '/docs'
    })
    app.register(authController, { prefix: '/auth' });
    app.register(articlesController, { prefix: '/articles' });

    return app

}


if (import.meta.url == `file://${process.argv[1]}`) {
    const app = buildApp()
    app.listen({ port: env.JOURNAL_API_PORT, host: '0.0.0.0' }, (err: Error | null) => {
        if (err) {
            app.log.error(err);
            console.error(err, "error starting server")
            process.exit(1)
        }
    })


}

