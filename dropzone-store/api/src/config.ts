import { z } from 'zod';

// Every setting the API reads, validated once at startup. On ECS the DB_* values come from the
// task definition and the RDS-managed secret (spec section 4).
const Env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(3000),
    DB_HOST: z.string().default('localhost'),
    DB_PORT: z.coerce.number().int().default(5433),
    DB_NAME: z.string().default('dropzone'),
    DB_USER: z.string().default('dropzone'),
    DB_PASSWORD: z.string().default('dropzone'),
    DB_SSL: z.enum(['off', 'verify']).default('off'),
    DB_CA_FILE: z.string().default('certs/global-bundle.pem'),
    DB_POOL_MAX: z.coerce.number().int().min(1).default(10),
    AUTH_MODE: z.enum(['cognito', 'dev']).default('dev'),
    COGNITO_USER_POOL_ID: z.string().optional(),
    COGNITO_CLIENT_ID: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.AUTH_MODE === 'dev' && env.NODE_ENV === 'production') {
      ctx.addIssue({ code: 'custom', message: 'AUTH_MODE=dev is refused in production' });
    }
    if (env.AUTH_MODE === 'cognito' && (!env.COGNITO_USER_POOL_ID || !env.COGNITO_CLIENT_ID)) {
      ctx.addIssue({ code: 'custom', message: 'AUTH_MODE=cognito needs the pool and client ids' });
    }
  });

export type Config = z.infer<typeof Env>;

export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
  return Env.parse(source);
}

export const CONFIG = Symbol('CONFIG');
