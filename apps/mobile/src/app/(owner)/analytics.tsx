import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/axios';
import { Order, Restaurant } from '@food-delivery/types';

type RestaurantOrder = Order & {
  items: {
    id: string;
    name: string;
    quantity: string;
    unitPrice: string;
  }[];
};

const PRIMARY = '#FF6B35';
const BACKGROUND = '#FFF8F5';
const CARD = '#FFFFFF';
const TEXT = '#2D211D';
const MUTED = '#8B7B74';
const BORDER = '#F2DDD5';

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#F59E0B',
  CONFIRMED: '#3B82F6',
  PREPARING: '#8B5CF6',
  READY: '#06B6D4',
  PICKED_UP: '#FF6B35',
  DELIVERED: '#22C55E',
  CANCELLED: '#EF4444',
};

export default function OwnerAnalyticsScreen() {
  const { data: restaurant, isLoading: restaurantLoading } =
    useQuery<Restaurant | null>({
      queryKey: ['my-restaurant'],
      queryFn: () =>
        api
          .get<Restaurant | null>('/restaurants/mine')
          .then((r) => r.data),
    });

  const { data: allOrders = [], isLoading: ordersLoading } = useQuery<
    RestaurantOrder[]
  >({
    queryKey: ['restaurant-orders'],
    queryFn: () =>
      api
        .get<RestaurantOrder[]>('/orders/restaurant')
        .then((r) => r.data),
    enabled: !!restaurant,
  });

  const todayOrders = useMemo(() => {
    const today = new Date().toDateString();

    return allOrders.filter(
      (order) =>
        new Date(order.createdAt).toDateString() === today,
    );
  }, [allOrders]);

  const totalRevenue = todayOrders
    .filter((order) => order.status !== 'CANCELLED')
    .reduce(
      (sum, order) => sum + Number(order.totalAmount),
      0,
    )
    .toFixed(2);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    todayOrders.forEach((order) => {
      counts[order.status] =
        (counts[order.status] ?? 0) + 1;
    });

    return counts;
  }, [todayOrders]);

  const isLoading = restaurantLoading || ordersLoading;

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
            Loading today's summary...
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
          Today's Summary
        </Text>

        <Text style={styles.date}>
          {new Date().toLocaleDateString(
            'en-US',
            {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            },
          )}
        </Text>
      </View>

      <View style={styles.revenueCard}>
        <Text style={styles.summaryTitle}>
          Today's Performance
        </Text>

        <View style={styles.revenueRow}>
          <View style={styles.revenueItem}>
            <Text style={styles.revenueValue}>
              {todayOrders.length}
            </Text>

            <Text style={styles.revenueLabel}>
              Orders
            </Text>
          </View>

          <View style={styles.revenueDivider} />

          <View style={styles.revenueItem}>
            <Text style={styles.revenueValue}>
              ₹{totalRevenue}
            </Text>

            <Text style={styles.revenueLabel}>
              Revenue
            </Text>
          </View>
        </View>
      </View>

      {Object.keys(statusCounts).length > 0 && (
        <View style={styles.statusBreakdown}>
          <Text style={styles.sectionTitle}>
            Order Status
          </Text>

          {Object.entries(statusCounts).map(
            ([status, count]) => {
              const statusColor =
                STATUS_COLORS[status] ?? '#999';

              return (
                <View
                  key={status}
                  style={styles.statusRow}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: statusColor,
                      },
                    ]}
                  />

                  <Text style={styles.statusLabel}>
                    {status.replace('_', ' ')}
                  </Text>

                  <View
                    style={[
                      styles.statusCountBadge,
                      {
                        backgroundColor:
                          statusColor + '18',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusCount,
                        {
                          color: statusColor,
                        },
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                </View>
              );
            },
          )}
        </View>
      )}

      {todayOrders.length === 0 ? (
        <View style={styles.centered}>
          <View style={styles.emptyIconContainer}>
            <Text style={styles.emptyIcon}>
              🍽️
            </Text>
          </View>

          <Text style={styles.emptyTitle}>
            No orders today
          </Text>

          <Text style={styles.emptyText}>
            New orders from your customers will
            appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={todayOrders}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.ordersHeading}>
              Today's Orders
            </Text>
          }
          renderItem={({ item }) => {
            const statusColor =
              STATUS_COLORS[item.status] ?? '#999';

            const itemNames = item.items
              .map(
                (menuItem) =>
                  `${menuItem.quantity}× ${menuItem.name}`,
              )
              .join(', ');

            return (
              <View style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderLabel}>
                      ORDER
                    </Text>

                    <Text style={styles.orderId}>
                      #
                      {item.id
                        .slice(0, 8)
                        .toUpperCase()}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          statusColor + '18',
                        borderColor:
                          statusColor + '35',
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
                      {item.status.replace(
                        '_',
                        ' ',
                      )}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <Text style={styles.itemsLabel}>
                  ORDER ITEMS
                </Text>

                <Text style={styles.menuItems}>
                  {itemNames}
                </Text>

                <View style={styles.divider} />

                <View style={styles.orderFooter}>
                  <View>
                    <Text style={styles.itemCount}>
                      {item.items.length} item
                      {item.items.length !== 1
                        ? 's'
                        : ''}
                    </Text>
                  </View>

                  <View style={styles.totalContainer}>
                    <Text style={styles.totalLabel}>
                      TOTAL
                    </Text>

                    <Text style={styles.orderTotal}>
                      ₹
                      {Number(
                        item.totalAmount,
                      ).toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>
            );
          }}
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

  date: {
    fontSize: 14,
    color: MUTED,
    marginTop: 5,
  },

  revenueCard: {
    backgroundColor: PRIMARY,
    marginHorizontal: 16,
    borderRadius: 22,
    padding: 22,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 4,
  },

  summaryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 18,
  },

  revenueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  revenueItem: {
    flex: 1,
    alignItems: 'center',
  },

  revenueValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  revenueLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 5,
  },

  revenueDivider: {
    width: 1,
    height: 50,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },

  statusBreakdown: {
    marginHorizontal: 16,
    backgroundColor: CARD,
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: BORDER,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: TEXT,
    marginBottom: 14,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },

  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },

  statusLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: TEXT,
  },

  statusCountBadge: {
    minWidth: 30,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  statusCount: {
    fontSize: 13,
    fontWeight: '800',
  },

  list: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },

  ordersHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: TEXT,
    marginBottom: 12,
  },

  orderCard: {
    backgroundColor: CARD,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 2,
  },

  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  orderLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: MUTED,
    letterSpacing: 1,
  },

  orderId: {
    fontSize: 16,
    fontWeight: '800',
    color: TEXT,
    marginTop: 3,
  },

  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  divider: {
    height: 1,
    backgroundColor: '#F4E9E5',
    marginVertical: 14,
  },

  itemsLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: MUTED,
    letterSpacing: 1,
    marginBottom: 6,
  },

  menuItems: {
    fontSize: 14,
    color: '#5F514B',
    lineHeight: 21,
    fontWeight: '500',
  },

  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },

  itemCount: {
    fontSize: 13,
    fontWeight: '600',
    color: MUTED,
  },

  totalContainer: {
    alignItems: 'flex-end',
  },

  totalLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: MUTED,
    letterSpacing: 1,
    marginBottom: 3,
  },

  orderTotal: {
    fontSize: 19,
    fontWeight: '800',
    color: PRIMARY,
  },

  emptyIconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#FFF0EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  emptyIcon: {
    fontSize: 40,
  },

  emptyTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: TEXT,
  },

  emptyText: {
    fontSize: 14,
    color: MUTED,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },
});