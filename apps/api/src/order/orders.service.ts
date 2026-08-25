import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { desc, SQL, eq, inArray } from "drizzle-orm";
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "../db/schema";
import { OrderStatus, UserRole } from "@food-delivery/types";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrdersGateway } from "../gateway/order.gateway";
import { DriverService } from "../driver/driver.service";

@Injectable()
export class OrderService {
  constructor(
    @Inject("DB")
    private db: NeonHttpDatabase<typeof schema>,
    private ordersGateway: OrdersGateway,
    private driverService: DriverService,
  ) {}

  async create(customerId: string, dto: CreateOrderDto) {
  const orderItems = dto.items;

  if (!orderItems.length) {
    throw new BadRequestException(
      "Order must contain at least one item",
    );
  }

  const menuItemIds = orderItems.map(
    (item) => item.menuItemId,
  );

  const uniqueMenuItemIds = [
    ...new Set(menuItemIds),
  ];

  const menuItems = await this.db
    .select()
    .from(schema.menuItems)
    .where(
      inArray(
        schema.menuItems.id,
        uniqueMenuItemIds,
      ),
    );

  if (
    menuItems.length !==
    uniqueMenuItemIds.length
  ) {
    throw new BadRequestException(
      "One or more menu items not found",
    );
  }

  const allBelongToRestaurant =
    menuItems.every(
      (item) =>
        item.restaurantId ===
        dto.restaurantId,
    );

  if (!allBelongToRestaurant) {
    throw new BadRequestException(
      "All items must belong to the same restaurant",
    );
  }

  const total = orderItems.reduce(
    (sum, orderItem) => {
      const menuItem = menuItems.find(
        (item) =>
          item.id === orderItem.menuItemId,
      );

      if (!menuItem) {
        return sum;
      }

      return (
        sum +
        parseFloat(menuItem.price) *
          parseInt(orderItem.quantity, 10)
      );
    },
    0,
  );

  const [order] = await this.db
    .insert(schema.orders)
    .values({
      customerId,
      restaurantId: dto.restaurantId,
      deliveryAddress: dto.deliveryAddress,
      totalAmount: total.toFixed(2),
      status: "PENDING",
    })
    .returning();

  if (!order) {
    throw new BadRequestException(
      "Could not create order",
    );
  }

  await this.db
    .insert(schema.orderItems)
    .values(
      orderItems.map((item) => {
        const menuItem = menuItems.find(
          (menuItem) =>
            menuItem.id === item.menuItemId,
        );

        if (!menuItem) {
          throw new BadRequestException(
            "Menu item not found",
          );
        }

        return {
          orderId: order.id,
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: menuItem.price,
        };
      }),
    );

  return order;
}

  async FindByCustomer(
    customerId: string,
  ) {
    return this.finOrderWithDetails(eq(schema.orders.customerId, customerId));
  }

  async findByDriver(driverId: string){
    return this.finOrderWithDetails(eq(schema.orders.driverId, driverId));
  }

  async findMyOrders(userId: string, role:string){
    if(role === UserRole.DRIVER){
     return this.findByDriver(userId); 
    }
    return this.FindByCustomer(userId);
  }

  async findById(
    id: string,
    user: {
      sub: string;
      role: string;
    },
  ) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(
        eq(schema.orders.id, id),
      );

    if (!order) {
      throw new NotFoundException(
        "Order not Found",
      );
    }

    const canView =
      (user.role === UserRole.CUSTOMER &&
        order.customerId === user.sub) ||
      (user.role ===
        UserRole.RESTAURANT_OWNER &&
        (await this.isOwnerOfRestaurant(
          user.sub,
          order.restaurantId,
        ))) ||
      (user.role === UserRole.DRIVER &&
        order.driverId === user.sub);

    if (!canView) {
      throw new NotFoundException(
        "Order not Found",
      );
    }

    const items = await this.db
      .select()
      .from(schema.orderItems)
      .where(
        eq(
          schema.orderItems.orderId,
          id,
        ),
      );

    return {
      ...order,
      items,
    };
  }

 async findByRestaurant(ownerId: string) {
  const [restaurant] = await this.db
    .select()
    .from(schema.restaurants)
    .where(
      eq(schema.restaurants.ownerId, ownerId),
    );

  if (!restaurant) {
    throw new NotFoundException(
      "Restaurant not found",
    );
  }

  return this.finOrderWithDetails(
    eq(
      schema.orders.restaurantId,
      restaurant.id,
    ),
  );
}

  async updateStatus(
    orderId: string,
    newStatus: OrderStatus,
    user:{sub: string; role: string},
  ) {
    const [order] = await this.db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.id,orderId));

    if(!order) throw new NotFoundException('Order not found');

    this.validateTransition(order.status, newStatus, user.role);

    if(user.role === UserRole.RESTAURANT_OWNER){
      const[restaurant]= await this.db
      .select()
      .from(schema.restaurants)
      .where(eq(schema.restaurants.ownerId,user.sub));

      if(!restaurant || restaurant.id !== order.restaurantId){
        throw new ForbiddenException('This order does not belong to your restaurant');
      }
    }

    if(user.role === UserRole.DRIVER && order.driverId !== user.sub){
      throw new ForbiddenException('This order is not assign to you');
    }

    const [updated] = await this.db
    .update(schema.orders)
    .set({status: newStatus , updatedAt: new Date()})
    .where(eq(schema.orders.id, orderId))
    .returning();

    this.ordersGateway.emitOrderUpdate(updated);

    if (newStatus === 'READY'){
      await this.driverService.assignDriver(orderId);
    }

    return updated;
  }

  private validateTransition(
    currentStatus: string,
    newStatus: string,
    role: string,
  ) {
    const ownerTransitions: Record<string, string[]> = {
      CONFIRMED:['PREPARING','CANCELLED'],
      PREPARING:['READY','CANCELLED'],
    };

    const driverTransitions: Record<string, string[]> ={
      READY:['PICK_UP'],
      PICK_UP:['DELIVERED'],
    };

    const allowed =
    role === UserRole.RESTAURANT_OWNER
    ? (ownerTransitions[currentStatus] ?? [])
    : role === UserRole.DRIVER
    ? (driverTransitions[currentStatus] ?? [])
    : []

    if(!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${currentStatus} to ${newStatus}.`,
      )
    }
  }

  private async isOwnerOfRestaurant(
    ownerId: string,
    restaurantId: string,
  ) {
    const [restaurant] =
      await this.db
        .select()
        .from(schema.restaurants)
        .where(
          eq(
            schema.restaurants.ownerId,
            ownerId,
          ),
        );

    return restaurant?.id === restaurantId;
  }

  private async enrichOrders(
  orderRows: (typeof schema.orders.$inferSelect)[],
) {
  if (orderRows.length === 0) return [];

  const orderIds = orderRows.map((order) => order.id);

  const restaurantIds = [
    ...new Set(orderRows.map((order) => order.restaurantId)),
  ];

  const restaurants = await this.db
    .select({
      id: schema.restaurants.id,
      name: schema.restaurants.name,
      imageUrl: schema.restaurants.imageUrl,
    })
    .from(schema.restaurants)
    .where(
      inArray(
        schema.restaurants.id,
        restaurantIds,
      ),
    );

  const items = await this.db
    .select({
      id: schema.orderItems.id,
      orderId: schema.orderItems.orderId,
      menuItemId: schema.orderItems.menuItemId,
      quantity: schema.orderItems.quantity,
      unitPrice: schema.orderItems.unitPrice,
      name: schema.menuItems.name,
    })
    .from(schema.orderItems)
    .innerJoin(
      schema.menuItems,
      eq(
        schema.orderItems.menuItemId,
        schema.menuItems.id,
      ),
    )
    .where(
      inArray(
        schema.orderItems.orderId,
        orderIds,
      ),
    );

  const restaurantMap = Object.fromEntries(
    restaurants.map((restaurant) => [
      restaurant.id,
      restaurant,
    ]),
  );

  const itemsByOrder = items.reduce<
    Record<string, (typeof items)[number][]>
  >((groups, item) => {
    (groups[item.orderId] ??= []).push(item);
    return groups;
  }, {});

  return orderRows.map((order) => ({
    ...order,
    restaurant: restaurantMap[order.restaurantId],
    items: itemsByOrder[order.id] ?? [],
  }));
}

  private async finOrderWithDetails(where: SQL){
    const orderRows = await this.db
    .select()
    .from(schema.orders)
    .where(where)
    .orderBy(desc(schema.orders.createdAt));

    return this.enrichOrders(orderRows);
  }
}