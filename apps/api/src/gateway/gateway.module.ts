import { Module } from "@nestjs/common";
import { OrdersGateway } from "./order.gateway";

@Module({
    providers:[OrdersGateway],
    exports: [OrdersGateway],
})
export class GatewayModule {}