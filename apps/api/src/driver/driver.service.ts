import { Inject,Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from '../db/schema';
import { UserRole } from "@food-delivery/types";
import { OrdersGateway } from "../gateway/order.gateway";

@Injectable()
export class DriverService {
    constructor(
        @Inject('DB') private db:NeonHttpDatabase<typeof schema>,
        private ordersGateway: OrdersGateway,
    ){}

    async toggleOnline(driverId: string) {
        const [driver] = await this.db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id,driverId));

        if(!driver) throw new NotFoundException('Driver not found');

        const [updated] = await this.db
        .update(schema.users)
        .set({isOnline: !driver.isOnline})
        .where(eq(schema.users.id,driverId))
        .returning();

        return {isOnline: updated.isOnline};
    }

    async acceptOrder(orderId: string, driverId: string) {
    const [order] = await this.db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.id, orderId));

    if (!order) {
        throw new NotFoundException('Order not found');
    }

    if (order.driverId !== driverId) {
        throw new NotFoundException('Order not assigned to this driver');
    }

    const [updatedOrder] = await this.db
        .update(schema.orders)
        .set({
            driverId: driverId,
            status: 'PICKED_UP',
            updatedAt: new Date(),
        })
        .where(eq(schema.orders.id, orderId))
        .returning();

        this.ordersGateway.emitOrderUpdate(updatedOrder);
    return updatedOrder;
}

    async getStatus(driverId: string){
        const [driver] = await this.db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, driverId));

        if(!driver) throw new NotFoundException('Driver not found');
        return {isOnline: driver.isOnline};
    }

    async assignDriver(orderId: string){
        const [driver] = await this.db
        .select()
        .from(schema.users)
        .where(
            and(
                eq(schema.users.role,UserRole.DRIVER),
                eq(schema.users.isOnline, true),
            )
        );

        if(!driver){
            console.log('No online driver is available for delivery of order:',orderId);
            return null;
        }

        const [updatedOrder] = await this.db
        .update(schema.orders)
        .set({driverId: driver.id, updatedAt: new Date()})
        .where(eq(schema.orders.id,orderId))
        .returning();

        this.ordersGateway.emitDriverAssigned(driver.id,updatedOrder);

        return updatedOrder;
    }

    async declineOrder(orderId: string, driverId: string){
        const [order] = await this.db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.id,orderId));

        if(!order) throw new NotFoundException('Order not Found');
        if(order.driverId !== driverId){
            throw new NotFoundException('Order not found');
        }

        await this.db
        .update(schema.orders)
        .set({driverId: null, updatedAt: new Date()})
        .where(eq(schema.orders.id, orderId));

        await this.assignDriver(orderId);

        return {message:'Order decline'};
    }
}