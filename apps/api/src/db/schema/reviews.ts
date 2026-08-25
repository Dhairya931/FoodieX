import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { orders } from "./orders";
import { restaurants } from "./restaurants";
import { users } from "./users";

export const reviews = pgTable('reviews', {
    id:uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id').notNull().references(() => users.id),
    restaurantId:uuid('restaurant_id').notNull().references(() => restaurants.id),
    driverId: uuid('driver_id').references(() => users.id),
    orderID: uuid('order_id').notNull().references(() => orders.id),
    restaurantRatings: integer('restaurant_rating').notNull(),
    driverRating: integer('driver_rating'),
    comment:text('comment'),
    creadtedAt:timestamp('creadted_at').notNull().defaultNow(),
});

export type Review= typeof reviews.$inferSelect;
export type NewReview= typeof reviews.$inferInsert;