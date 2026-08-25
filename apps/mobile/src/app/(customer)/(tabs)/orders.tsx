import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Image,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { api } from "@/lib/axios";
import { Order } from "@food-delivery/types";

type EnrichedOrderItem = {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: string;
  unitPrice: string;
  name: string;
};

type OrderWithRestaurant = Order & {
  restaurant: {
    id: string;
    name: string;
    imageUrl: string | null;
  };
  items: EnrichedOrderItem[];
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#F59E0B",
  CONFIRMED: "#3B82F6",
  PREPARING: "#8B5CF6",
  READY: "#06B6D4",
  PICKED_UP: "#FF6B35",
  DELIVERED: "#22C55E",
  CANCELLED: "#EF4444",
};

function OrderCard({
  order,
  onPress,
}: {
  order: OrderWithRestaurant;
  onPress: () => void;
}) {
  const statusColor = STATUS_COLORS[order.status] ?? "#999";

  const date = new Date(order.createdAt).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const menuItems = order.items
    .map((item) => `${item.quantity}× ${item.name}`)
    .join(", ");

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.orderCard,
        pressed && styles.orderCardPressed,
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.restaurantContainer}>
          {order.restaurant?.imageUrl ? (
            <Image
              source={{ uri: order.restaurant.imageUrl }}
              style={styles.restaurantImage}
            />
          ) : (
            <View style={styles.restaurantImagePlaceholder}>
              <Text style={styles.restaurantPlaceholderText}>🍽️</Text>
            </View>
          )}

          <View style={styles.restaurantInfo}>
            <Text
              style={styles.restaurantName}
              numberOfLines={1}
            >
              {order.restaurant?.name ?? "Restaurant"}
            </Text>

            <Text style={styles.orderDate}>
              {date}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              borderColor: statusColor,
              backgroundColor: `${statusColor}15`,
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: statusColor,
              },
            ]}
          >
            {order.status.replace("_", " ")}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.itemsContainer}>
        <Text style={styles.itemsLabel}>
          ORDERED ITEMS
        </Text>

        {order.items.length > 0 ? (
          order.items.map((item, index) => (
            <View
              key={item.id}
              style={styles.menuItemRow}
            >
              <Text
                style={styles.itemName}
                numberOfLines={1}
              >
                {item.name}
              </Text>

              <Text style={styles.itemQuantity}>
                × {item.quantity}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.noItemsText}>
            No items found
          </Text>
        )}
      </View>

      <View style={styles.divider} />

      <View style={styles.orderDetails}>
        <View>
          <Text style={styles.detailLabel}>
            ITEMS
          </Text>

          <Text style={styles.detailValue}>
            {order.items.length}{" "}
            {order.items.length === 1 ? "item" : "items"}
          </Text>
        </View>

        <View style={styles.totalContainer}>
          <Text style={styles.detailLabel}>
            TOTAL
          </Text>

          <Text style={styles.totalAmount}>
            ₹{order.totalAmount}
          </Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.orderId}>
          #{order.id.slice(0, 8).toUpperCase()}
        </Text>

        <Text style={styles.viewDetails}>
          View Details →
        </Text>
      </View>
    </Pressable>
  );
}

export default function CustomerOrderScreen() {
  const {
    data: orders = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<OrderWithRestaurant[]>({
    queryKey: ["my-orders"],
    queryFn: () =>
      api
        .get<OrderWithRestaurant[]>("/orders/mine")
        .then((res) => res.data),
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#FF6B35" />
          <Text style={styles.loadingText}>
            Loading your orders...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.centered}>
          <Text style={styles.errorTitle}>
            Unable to load orders
          </Text>

          <Text style={styles.errorText}>
            Please try again.
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => refetch()}
          >
            <Text style={styles.retryButtonText}>
              Try Again
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.heading}>Your Orders</Text>

        <Text style={styles.subHeading}>
          View and track your previous orders
        </Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          orders.length === 0 && styles.emptyListContent,
        ]}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            onPress={() =>
              router.push(`/(customer)/order/${item.id}`)
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <Text style={styles.emptyIcon}>🧾</Text>
            </View>

            <Text style={styles.emptyTitle}>
              No orders yet
            </Text>

            <Text style={styles.emptyText}>
              Your order history will appear here once you place an order.
            </Text>

            <Pressable
              style={styles.browseButton}
              onPress={() =>
                router.push("/(customer)/(tabs)/(home)")
              }
            >
              <Text style={styles.browseButtonText}>
                Browse Restaurants
              </Text>
            </Pressable>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const CARD = "#FFFFFF";
const TEXT = "#222222";
const MUTED = "#777777";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: MUTED,
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },

  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: TEXT,
  },

  subHeading: {
    marginTop: 5,
    fontSize: 14,
    color: MUTED,
  },

  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  orderCard: {
    backgroundColor: CARD,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F4E1D9",

    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  orderCardPressed: {
    opacity: 0.9,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  restaurantContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },

  restaurantImage: {
    width: 52,
    height: 52,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: "#FFF0EA",
  },

  restaurantImagePlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#FFF0EA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  restaurantPlaceholderText: {
    fontSize: 24,
  },

  restaurantInfo: {
    flex: 1,
  },

  restaurantName: {
    fontSize: 17,
    fontWeight: "700",
    color: TEXT,
  },

  orderDate: {
    fontSize: 13,
    color: MUTED,
    marginTop: 4,
  },

  statusBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },

  divider: {
    height: 1,
    backgroundColor: "#F3E8E3",
    marginVertical: 15,
  },

  itemsContainer: {
    marginBottom: 14,
  },

  itemsLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: "#999",
    marginBottom: 7,
  },

  itemsText: {
    fontSize: 14,
    color: TEXT,
    lineHeight: 21,
  },

  itemName: {
    fontSize: 14,
    fontWeight: "600",
    color: TEXT,
    lineHeight: 21,
  },

  itemQuantity: {
    fontSize: 13,
    color: MUTED,
    marginLeft: 4,
  },
  menuItemRow: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingVertical: 5,
  paddingHorizontal: 10,
  backgroundColor: "#FFF8F4",
  borderRadius: 10,
  marginBottom: 6,
},

noItemsText: {
  fontSize: 13,
  color: MUTED,
  fontStyle: "italic",
},

  moreItemsText: {
    marginTop: 4,
    fontSize: 13,
    color: PRIMARY,
    fontWeight: "600",
  },

  orderDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  detailLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#999",
    marginBottom: 5,
  },

  detailValue: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT,
  },

  totalContainer: {
    alignItems: "flex-end",
  },

  totalAmount: {
    fontSize: 19,
    fontWeight: "800",
    color: PRIMARY,
  },

  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
  },

  orderId: {
    fontSize: 12,
    color: "#888",
    fontWeight: "600",
  },

  viewDetails: {
    fontSize: 13,
    color: PRIMARY,
    fontWeight: "700",
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: TEXT,
  },

  errorText: {
    fontSize: 14,
    color: MUTED,
    marginTop: 8,
    textAlign: "center",
  },

  retryButton: {
    marginTop: 20,
    backgroundColor: PRIMARY,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: PRIMARY,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },

  emptyIconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#FFF0EA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },

  emptyIcon: {
    fontSize: 42,
  },

  emptyTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: TEXT,
  },

  emptyText: {
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 8,
  },

  browseButton: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 24,
    paddingVertical: 15,
    borderRadius: 16,
    marginTop: 24,
    shadowColor: PRIMARY,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  browseButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});