import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { api } from '@/lib/axios';
import { Order } from '@food-delivery/types';

type DriverOrderItem = {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: string;
  unitPrice: string;
  name: string;
};

type DriverOrder = Order & {
  restaurant: {
    id: string;
    name: string;
    imageUrl?: string | null;
  };
  items: DriverOrderItem[];
};

const PRIMARY = '#FF6835';
const BACKGROUND = '#FFF8F5';
const CARD = '#FFFFFF';
const TEXT = '#2B211E';
const MUTED = '#8C7A73';
const BORDER = '#F4E1D9';

const STATUS_COLORS: Record<string, string> = {
  READY: '#06B6D4',
  PICKED_UP: PRIMARY,
  DELIVERED: '#22C55E',
  CANCELLED: '#EF4444',
};

function DeliveryCard({
  order,
  onPress,
}: {
  order: DriverOrder;
  onPress?: () => void;
}) {
  const statusColor = STATUS_COLORS[order.status] ?? '#999';

  const date = new Date(order.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const isActive = order.status === 'PICKED_UP';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        isActive && styles.cardActive,
        pressed && isActive && styles.cardPressed,
      ]}
      onPress={onPress}
      disabled={!isActive}
    >
      <View style={styles.cardHeader}>
        <View style={styles.restaurantContainer}>
          {order.restaurant.imageUrl ? (
            <Image
              source={{ uri: order.restaurant.imageUrl }}
              style={styles.restaurantImage}
            />
          ) : (
            <View style={styles.restaurantPlaceholder}>
              <Text style={styles.restaurantPlaceholderText}>🍽️</Text>
            </View>
          )}

          <View style={styles.restaurantInfo}>
            <Text
              style={styles.restaurant}
              numberOfLines={1}
            >
              {order.restaurant.name}
            </Text>

            <Text style={styles.date}>{date}</Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusColor + '18',
              borderColor: statusColor + '40',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: statusColor },
            ]}
          >
            {order.status.replace('_', ' ')}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.itemsSection}>
        <Text style={styles.sectionLabel}>
          ORDER ITEMS
        </Text>

        {order.items?.length > 0 ? (
          <View style={styles.itemsContainer}>
            {order.items.map((item) => (
              <View
                key={item.id}
                style={styles.menuItemRow}
              >
                <View style={styles.itemQuantityBadge}>
                  <Text style={styles.itemQuantity}>
                    {item.quantity}×
                  </Text>
                </View>

                <Text
                  style={styles.menuItemName}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.noItemsText}>
            No item details available
          </Text>
        )}
      </View>

      <View style={styles.divider} />

      <View style={styles.addressContainer}>
        <Text style={styles.addressLabel}>
          DELIVERY ADDRESS
        </Text>

        <Text
          style={styles.address}
          numberOfLines={2}
        >
          {order.deliveryAddress}
        </Text>
      </View>

      <View style={styles.bottomDivider} />

      <View style={styles.cardFooter}>
        <View>
          <Text style={styles.totalLabel}>
            ORDER TOTAL
          </Text>

          <Text style={styles.total}>
            ₹{Number(order.totalAmount).toFixed(2)}
          </Text>
        </View>

        {isActive && (
          <View style={styles.activeDelivery}>
            <Text style={styles.activeDeliveryText}>
              View Delivery →
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function DriverHistoryScreen() {
  const { data: orders = [], isLoading } = useQuery<DriverOrder[]>({
    queryKey: ['driver-orders'],
    queryFn: () =>
      api
        .get<DriverOrder[]>('/orders/mine')
        .then((r) => r.data),
  });

  const deliveredCount = orders.filter(
    (o) => o.status === 'DELIVERED',
  ).length;

  const inProgressCount = orders.filter((o) =>
    ['READY', 'PICKED_UP'].includes(o.status),
  ).length;

  if (isLoading) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={['top']}
      >
        <View style={styles.centered}>
          <ActivityIndicator
            size="large"
            color={PRIMARY}
          />

          <Text style={styles.loadingText}>
            Loading deliveries...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top']}
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          My Deliveries
        </Text>

        <Text style={styles.subtitle}>
          Track your assigned and completed orders
        </Text>
      </View>

      {orders.length > 0 && (
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValueLight}>
              {inProgressCount}
            </Text>

            <Text style={styles.summaryLabelLight}>
              In Progress
            </Text>
          </View>

          <View
            style={[
              styles.summaryCard,
              styles.summaryCardSecondary,
            ]}
          >
            <Text style={styles.summaryValue}>
              {deliveredCount}
            </Text>

            <Text style={styles.summaryLabel}>
              Completed
            </Text>
          </View>
        </View>
      )}

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Text style={styles.emptyIcon}>🛵</Text>
          </View>

          <Text style={styles.emptyText}>
            No deliveries yet
          </Text>

          <Text style={styles.emptySubText}>
            Your assigned and completed deliveries will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <DeliveryCard
              order={item}
              onPress={
                item.status === 'PICKED_UP'
                  ? () =>
                      router.push(
                        `/(driver)/active`,
                      )
                  : undefined
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingBottom: 18,
  },

  title: {
    fontSize: 30,
    fontWeight: '800',
    color: TEXT,
  },

  subtitle: {
    marginTop: 5,
    fontSize: 14,
    color: MUTED,
  },

  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 8,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: PRIMARY,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',

    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  summaryCardSecondary: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },

  summaryValueLight: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  summaryLabelLight: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '600',
    color: '#FFF3EE',
  },

  summaryValue: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT,
  },

  summaryLabel: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '600',
    color: MUTED,
  },

  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 30,
    gap: 14,
  },

  card: {
    backgroundColor: CARD,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,

    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  cardActive: {
    borderWidth: 2,
    borderColor: PRIMARY,
  },

  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  restaurantContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },

  restaurantImage: {
    width: 52,
    height: 52,
    borderRadius: 15,
    marginRight: 12,
    backgroundColor: '#FFF0EA',
  },

  restaurantPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 15,
    marginRight: 12,
    backgroundColor: '#FFF0EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  restaurantPlaceholderText: {
    fontSize: 24,
  },

  restaurantInfo: {
    flex: 1,
  },

  restaurant: {
    fontSize: 17,
    fontWeight: '700',
    color: TEXT,
  },

  date: {
    marginTop: 4,
    fontSize: 12,
    color: MUTED,
  },

  statusBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },

  divider: {
    height: 1,
    backgroundColor: '#F3E8E3',
    marginVertical: 14,
  },

  bottomDivider: {
    height: 1,
    backgroundColor: '#F3E8E3',
    marginTop: 14,
    marginBottom: 12,
  },

  itemsSection: {
    gap: 8,
  },

  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#999',
  },

  itemsContainer: {
    gap: 7,
  },

  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  itemQuantityBadge: {
    minWidth: 28,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#FFF0EA',
    marginRight: 9,
    alignItems: 'center',
  },

  itemQuantity: {
    fontSize: 12,
    fontWeight: '800',
    color: PRIMARY,
  },

  menuItemName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: TEXT,
  },

  noItemsText: {
    fontSize: 13,
    color: MUTED,
  },

  addressContainer: {
    gap: 5,
  },

  addressLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#999',
  },

  address: {
    fontSize: 14,
    lineHeight: 20,
    color: TEXT,
    fontWeight: '500',
  },

  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  totalLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#999',
    marginBottom: 4,
  },

  total: {
    fontSize: 20,
    fontWeight: '800',
    color: PRIMARY,
  },

  activeDelivery: {
    backgroundColor: '#FFF0EA',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },

  activeDeliveryText: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY,
  },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },

  emptyIconContainer: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#FFF0EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  emptyIcon: {
    fontSize: 42,
  },

  emptyText: {
    fontSize: 21,
    fontWeight: '800',
    color: TEXT,
  },

  emptySubText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: MUTED,
    textAlign: 'center',
  },
});