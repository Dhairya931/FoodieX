import { Module } from "@nestjs/common";
import { OrdersController } from "./orders.controller";
import { OrderService } from "./orders.service";
import { AuthModule } from "../auth/auth.module";
import { GatewayModule } from "../gateway/gateway.module";
import { DriverModule } from "../driver/driver.module";

@Module({
    imports: [AuthModule, GatewayModule,DriverModule],
    controllers: [OrdersController],
    providers:[OrderService],
})
export class OrdersModule {}