export type TicketInput = {
  name: string
  price: number
  quantity: number
  details: string
  imageUrl: string
  imagePath: string
  isVisible: boolean
}

const ticketImagePathPattern = /^ticket-images\/[a-zA-Z0-9._-]{1,180}$/

export function parseTicketInput(value: unknown): TicketInput | null {
  if (!value || typeof value !== 'object') return null

  const input = value as Record<string, unknown>
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const details = typeof input.details === 'string' ? input.details.trim() : ''
  const price = typeof input.price === 'number' ? input.price : Number.NaN
  const quantity = typeof input.quantity === 'number' ? input.quantity : Number.NaN
  const imageUrl = typeof input.imageUrl === 'string' ? input.imageUrl : ''
  const imagePath = typeof input.imagePath === 'string' ? input.imagePath : ''
  const isVisible = input.isVisible

  if (!name || name.length > 120 || details.length > 4000) return null
  if (!Number.isFinite(price) || price < 0 || price > 9999999999) return null
  if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-7) return null
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1000000) return null
  if (typeof isVisible !== 'boolean' || !ticketImagePathPattern.test(imagePath)) return null

  try {
    const parsedUrl = new URL(imageUrl)
    const decodedPath = decodeURIComponent(parsedUrl.pathname.slice(1))
    if (
      parsedUrl.protocol !== 'https:' ||
      !parsedUrl.hostname.endsWith('.public.blob.vercel-storage.com') ||
      parsedUrl.username ||
      parsedUrl.password ||
      decodedPath !== imagePath
    ) {
      return null
    }
  } catch {
    return null
  }

  return { name, price, quantity, details, imageUrl, imagePath, isVisible }
}

export function isTicketImagePath(value: unknown): value is string {
  return typeof value === 'string' && ticketImagePathPattern.test(value)
}
