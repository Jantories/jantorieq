import {
  boolean,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const eventTickets = pgTable('event_tickets', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  price: numeric('price', { precision: 12, scale: 2, mode: 'number' }).notNull().default(0),
  quantity: integer('quantity').notNull().default(0),
  details: text('details').notNull().default(''),
  imageUrl: text('image_url').notNull(),
  imagePath: text('image_path').notNull(),
  isVisible: boolean('is_visible').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export type EventTicket = typeof eventTickets.$inferSelect
