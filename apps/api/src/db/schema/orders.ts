import { numeric, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { menuItems } from "./menus";
import { restaurants } from "./restaurants";
import { users } from "./users";
import { time } from "console";

export const orderStatusEnum = pgEnum('order_status', [
    'PENDING',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'PICKED_UP',
    'DELIVERED',
    'CANCELLED'
]);

export const orders= pgTable('orders',{
    id:uuid('id').primaryKey().defaultRandom(),
    customerId:uuid('customer_id').notNull().references(() => users.id,{onDelete:'cascade'}),
    restaurantId:uuid('restaurant_id').notNull().references(() => restaurants.id, {onDelete:'cascade'}),
    driverId: uuid('driver_id').references( () => users.id, {onDelete:'cascade'}),
    status:orderStatusEnum('status').notNull().default('PENDING'),
    totalAmount:numeric('total_ammount',{precision:10,scale:2}).notNull(),
    deliveryAddress:text('delivery_address').notNull(),
    stripePaymentIntentId: text('stripe_payment_intent_id'),
    createdAt:timestamp('created_at').notNull().defaultNow(),
    updatedAt:timestamp('updated_at').notNull().defaultNow()
});

export const orderItems = pgTable('order_items', {
    id:uuid('id').notNull().defaultRandom(),
    orderId:uuid('order_id').notNull().references( () => orders.id, {onDelete:'cascade'}),
    menuItemId:uuid('menu_item_id').notNull().references( () => menuItems.id),
    quantity:numeric('quantity').notNull(),
    unitPrice:numeric('unit_price', {precision:10, scale:2}).notNull(),
    createdAt:timestamp('created_at').notNull().defaultNow()
});

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;