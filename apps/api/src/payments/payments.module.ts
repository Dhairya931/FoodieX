import { Module } from "@nestjs/common";
import { PaymentController } from "./payments.controller";
import { PaymentsService } from "./payments.service";
import { AuthModule } from "../auth/auth.module";
import { GatewayModule } from "../gateway/gateway.module";

@Module({
    imports: [AuthModule,GatewayModule],
    controllers: [PaymentController],
    providers: [PaymentsService],
})
export class PaymentsModule {}