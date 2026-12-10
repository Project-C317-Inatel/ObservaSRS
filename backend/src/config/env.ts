import 'dotenv/config';

import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(3333),
  CORS_ORIGIN: z.url().default('http://localhost:5173'),
  API_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(10000).default(300),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(3600),
  AUTH_COOKIE_NAME: z.string().min(1).default('observasrs_sessao'),
  RELATORIOS_STORAGE_DIR: z.string().trim().min(1).default('storage/relatorios'),
  GEMINI_API_KEY: z.string().trim().default(''),
  GEMINI_MODEL: z
    .string()
    .regex(/^gemini-[a-z0-9.-]+$/)
    .default('gemini-3.1-flash-lite'),
  CHAT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(15000),
  CHAT_MAX_CONCURRENT_REQUESTS: z.coerce.number().int().min(1).max(20).default(3),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const details = z.prettifyError(result.error);
  throw new Error(`Variaveis de ambiente invalidas:\n${details}`);
}

export const env = result.data;
