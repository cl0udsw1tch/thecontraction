import { z } from 'zod'

const envSchema = z.object({
    API_URL: z.string(),
    HOSTNAME: z.string(),
    TC_WEB_PORT: z.coerce.number().int()
})

export const env = envSchema.parse(process.env) 
