import { createHmac, timingSafeEqual } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { pool } from '@/lib/db'

function matchesSecret(candidate: string | null | undefined, expected: string | undefined) {
  if (!candidate || !expected) return false
  const candidateDigest = createHmac('sha256', 'admin-setup-check').update(candidate).digest()
  const expectedDigest = createHmac('sha256', 'admin-setup-check').update(expected).digest()
  return timingSafeEqual(candidateDigest, expectedDigest)
}

const configuredOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

export const auth = betterAuth({
  database: pool,
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 12,
  },
  trustedOrigins: [
    ...configuredOrigins,
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (context.path !== '/sign-up/email') return

      const email =
        typeof context.body?.email === 'string' ? context.body.email.trim().toLowerCase() : ''
      const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
      const setupToken = context.headers?.get('x-admin-setup-token')

      if (
        !adminEmail ||
        email !== adminEmail ||
        !matchesSecret(setupToken, process.env.ADMIN_SETUP_TOKEN)
      ) {
        throw new APIError('FORBIDDEN', { message: 'Admin setup is unavailable' })
      }

      const existingAdmin = await pool.query(
        'SELECT 1 FROM public."user" WHERE lower(email) = $1 LIMIT 1',
        [adminEmail],
      )

      if (existingAdmin.rowCount) {
        throw new APIError('FORBIDDEN', { message: 'Admin setup is unavailable' })
      }
    }),
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
