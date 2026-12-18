import 'server-only'

import { auth, getSameOriginList } from '@/lib/auth'

export async function getAdminSession(headers: Headers) {
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (!configuredAdmin) return null

  const session = await auth.api.getSession({ headers })
  if (!session?.user?.email) return null

  return session.user.email.trim().toLowerCase() === configuredAdmin ? session : null
}

export async function isTrustedAppOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin || origin === 'null') return false

  if (getSameOriginList(request).includes(origin)) return true

  const context = await auth.$context
  return context.trustedOrigins.includes(origin)
}
