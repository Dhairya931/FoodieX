import { IsEnum } from "class-validator";
import { OrderStatus } from "@food-delivery/types";

export class UpdateStatusDto {
    @IsEnum(OrderStatus)
    status!: OrderStatus;
}