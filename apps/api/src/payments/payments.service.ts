import { BadRequestException, Inject, Injectable, NotFoundException, RawBody } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import Stripe from 'stripe';
import * as schema from '../db/schema';
import { OrdersGateway } from "../gateway/order.gateway";

@Injectable()
export class PaymentsService{
    private stripe: InstanceType<typeof Stripe>;

    constructor(@Inject('DB') private db: NeonHttpDatabase<typeof schema>,
private ordersGateway: OrdersGateway,
){
        this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    }

    async createPaymentIntent(orderId: string, customerId: string){
        const [order] = await this.db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.id,orderId));

        if(!order) throw new NotFoundException('Order not Found');

        if(order.customerId !== customerId){
            throw new NotFoundException('Order not found');
        }

        if(order.status !== 'PENDING'){
            throw new BadRequestException('Order is no longer in pending state');
        }

        const amount = Math.round(parseFloat(order.totalAmount) * 100);

if (amount < 5000) {
  throw new BadRequestException(
    "Minimum order amount is ₹50"
  );
}

        const PaymentIntent= await this.stripe.paymentIntents.create({
            amount:Math.round(parseFloat(order.totalAmount) * 100),
            currency:'inr',
            metadata:{
                orderId: order.id,
            },
        });

        await this.db
        .update(schema.orders)
        .set({stripePaymentIntentId: PaymentIntent.id})
        .where(eq(schema.orders.id, orderId));

        return{ clientSecret: PaymentIntent.client_secret};
    }

    async handleWebhook(rawBody: Buffer, signature: string){
        let event: ReturnType<typeof this.stripe.webhooks.constructEvent>; 

        try{
            event =  this.stripe.webhooks.constructEvent(
                rawBody,
                signature,
                process.env.STRIPE_WEBHOOK_SECRET!,
            );
        }catch{
            throw new BadRequestException('Invalid webhook signature');
        }

        if(event.type === 'payment_intent.succeeded') {
            type StripePaymentIntent = Awaited<
            ReturnType<typeof this.stripe.paymentIntents.create>
            >;
            const paymentIntent = event.data.object as StripePaymentIntent;

            const [order] = await this.db
            .select()
            .from(schema.orders)
            .where(eq(schema.orders.stripePaymentIntentId, paymentIntent.id));

            if(!order) return {received: true};

            if(order.status === 'CONFIRMED') return {received: true};

            const[updated] = await this.db
            .update(schema.orders)
            .set({status: 'CONFIRMED', updatedAt: new Date()})
            .where(eq(schema.orders.id, order.id))
            .returning();

            this.ordersGateway.emitOrderUpdate(updated);
        }

        return {received: true};
    }
}