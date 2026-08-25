import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { api } from '@/lib/axios';
import { Restaurant, Order } from '@food-delivery/types';
import { useRestaurantSocket } from '@/hooks/use-order-socket';

type RestaurantOrderItem = {
  id: string;
  menuItemId: string;
  name: string;
  quantity: string;
  unitPrice: string;
  imageUrl?: string | null;
};

type RestaurantOrder = Order & {
  items: RestaurantOrderItem[];
};

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: '#3B82F6',
  PREPARING: '#F59E0B',
  READY: '#10B981',
  PICKED_UP: '#8B5CF6',
  DELIVERED: '#6B7280',
  CANCELLED: '#EF4444',
};

const TAB_BAR_OFFSET = 88;

export default function OwnerHomeScreen() {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  const {
    data: restaurant,
    isLoading,
    isFetching,
  } = useQuery<Restaurant | null>({
    queryKey: ['my-restaurant'],
    queryFn: () =>
      api
        .get<Restaurant | null>('/restaurants/mine')
        .then((res) => res.data),
  });

  const restaurantUpdate = useRestaurantSocket(restaurant?.id ?? null);

  useEffect(() => {
    if (restaurantUpdate) {
      queryClient.invalidateQueries({ queryKey: ['restaurant-orders'] });
    }
  }, [restaurantUpdate, queryClient]);

  const {
    data: orders = [],
    refetch,
    isRefetching,
  } = useQuery<RestaurantOrder[]>({
    queryKey: ['restaurant-orders'],
    queryFn: () => api.get<RestaurantOrder[]>('/orders/restaurant').then((r) => r.data),
    enabled: !!restaurant,
  });

  const { mutate: toggleOpen } = useMutation({
    mutationFn: () =>
      api.patch(`/restaurants/${restaurant?.id}`, {
        isOpen: !restaurant?.isOpen,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['my-restaurant'] }),
  });

  const { mutate: updateStatus } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['restaurant-orders'] }),
    onError: (e: any) =>
      Alert.alert(
        'Error',
        e?.response?.data?.message ?? 'Could not update status',
      ),
  });

  useEffect(() => {
    if (isLoading) return;
    if (!restaurant) {
      router.replace('/(owner)/(index)/create-restaurant');
    }
  }, [restaurant, isLoading, isFetching]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  const activeOrders = orders.filter((o) =>
    ['CONFIRMED', 'PREPARING', 'READY', 'PICKED_UP'].includes(o.status),
  );

  const pastOrders = orders.filter((o) =>
    ['DELIVERED', 'CANCELLED'].includes(o.status),
  );

  function renderActionButton(order: Order) {
    if (order.status === 'CONFIRMED') {
      return (
        <Pressable
          style={[styles.actionButton, { backgroundColor: PRIMARY }]}
          onPress={() => updateStatus({ id: order.id, status: 'PREPARING' })}
        >
          <Text style={styles.actionButtonText}>Start Preparing</Text>
        </Pressable>
      );
    }
    if (order.status === 'PREPARING') {
      return (
        <Pressable
          style={[styles.actionButton, { backgroundColor: GREEN }]}
          onPress={() => updateStatus({ id: order.id, status: 'READY' })}
        >
          <Text style={styles.actionButtonText}>Mark Ready</Text>
        </Pressable>
      );
    }
    return null;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topSection}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {restaurant?.name}
          </Text>

          <Pressable
            style={[
              styles.toggleButton,
              restaurant?.isOpen ? styles.open : styles.closed,
            ]}
            onPress={() => toggleOpen()}
          >
            <Text style={styles.toggleText}>
              {restaurant?.isOpen ? 'Open' : 'Closed'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          style={styles.editButton}
          onPress={() => router.push('/(owner)/(index)/edit-restaurant')}
        >
          <Text style={styles.editButtonText}>Edit Restaurant</Text>
        </Pressable>

        <FlatList
          style={styles.list}
          data={activeOrders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + TAB_BAR_OFFSET },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={void refetch}
            />
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>No active orders</Text>
            </View>
          }
          ListHeaderComponent={
            activeOrders.length > 0 ? (
              <Text style={styles.sectionTitle}>
                Active Orders ({activeOrders.length})
              </Text>
            ) : null
          }
          ListFooterComponent={
            pastOrders.length > 0 ? (
              <View>
                <Text style={styles.sectionTitle}>Past Orders</Text>
                {pastOrders.slice(0, 5).map((order) => (
                  <View key={order.id} style={styles.orderCard}>
                    <View style={styles.orderHeader}>
                      <Text style={styles.orderId}>
                        #{order.id.slice(0, 8).toUpperCase()}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: STATUS_COLORS[order.status] + '20',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: STATUS_COLORS[order.status] },
                          ]}
                        >
                          {order.status}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.orderTotal}>₹{order.totalAmount}</Text>
                    <Text style={styles.orderAddress} numberOfLines={1}>
                      {order.deliveryAddress}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null
          }
          renderItem={({ item: order }) => (
            <View style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderId}>
                  #{order.id.slice(0, 8).toUpperCase()}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: STATUS_COLORS[order.status] + '20' },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: STATUS_COLORS[order.status] },
                    ]}
                  >
                    {order.status}
                  </Text>
                </View>
              </View>
             <Text style={styles.orderTotal}>
  ₹{order.totalAmount}
</Text>

<View style={styles.itemsSection}>
  <Text style={styles.itemsTitle}>
    Order Items
  </Text>

  {order.items.map((item) => (
    <View
      key={item.id}
      style={styles.orderItem}
    >
      <View style={styles.itemQuantity}>
        <Text style={styles.itemQuantityText}>
          {item.quantity}×
        </Text>
      </View>

      <View style={styles.itemDetails}>
        <Text
          style={styles.itemName}
          numberOfLines={1}
        >
          {item.name}
        </Text>

        <Text style={styles.itemPrice}>
          ₹{item.unitPrice} each
        </Text>
      </View>

      <Text style={styles.itemTotal}>
        ₹
        {(
          parseFloat(item.unitPrice) *
          parseInt(item.quantity, 10)
        ).toFixed(2)}
      </Text>
    </View>
  ))}
</View>

<View style={styles.addressSection}>
  <Text style={styles.addressLabel}>
    Delivery Address
  </Text>

  <Text
    style={styles.orderAddress}
    numberOfLines={2}
  >
    {order.deliveryAddress}
  </Text>
</View>

{renderActionButton(order)}
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}
const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const TEXT = "#222222";
const MUTED = "#777777";
const BORDER = "#F2D9CF";
const LIGHT_ORANGE = "#FFF0E9";
const GREEN = "#4CAF50";
const RED = "#F44336";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  topSection: {
    flex: 1,
    width: "100%",
    paddingTop: 8,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 15,
    gap: 12,
  },

  name: {
    flex: 1,
    flexShrink: 1,
    fontSize: 26,
    fontWeight: "800",
    color: TEXT,
  },

  toggleButton: {
    flexShrink: 0,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 5,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    elevation: 3,
  },

  open: {
    backgroundColor: GREEN,
  },

  closed: {
    backgroundColor: RED,
  },

  toggleText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 13,
  },

  editButton: {
    marginHorizontal: 20,
    marginBottom: 18,
    backgroundColor: "#FFFFFF",
    paddingVertical: 15,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  editButtonText: {
    fontSize: 15,
    fontWeight: "800",
    color: PRIMARY,
  },

  list: {
    flex: 1,
    width: "100%",
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 55,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    marginBottom: 14,
    color: TEXT,
  },

  emptyText: {
    fontSize: 16,
    color: MUTED,
    fontWeight: "600",
  },

  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 18,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.055,
    shadowRadius: 9,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
    gap: 8,
  },

  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  orderId: {
    fontSize: 15,
    fontWeight: "800",
    color: TEXT,
  },

  statusBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  orderTotal: {
    fontSize: 20,
    fontWeight: "800",
    color: PRIMARY,
    marginTop: 3,
  },

  itemsSection: {
  backgroundColor: LIGHT_ORANGE,
  borderRadius: 15,
  padding: 13,
  marginTop: 5,
  marginBottom: 2,
},

itemsTitle: {
  fontSize: 13,
  fontWeight: "800",
  color: TEXT,
  marginBottom: 9,
},

orderItem: {
  flexDirection: "row",
  alignItems: "center",
  paddingVertical: 8,
  borderBottomWidth: 1,
  borderBottomColor: "#F8DCD0",
},

itemQuantity: {
  width: 38,
  height: 30,
  borderRadius: 9,
  backgroundColor: "#FFFFFF",
  alignItems: "center",
  justifyContent: "center",
  marginRight: 10,
},

itemQuantityText: {
  fontSize: 12,
  fontWeight: "800",
  color: PRIMARY,
},

itemDetails: {
  flex: 1,
  minWidth: 0,
},

itemName: {
  fontSize: 14,
  fontWeight: "700",
  color: TEXT,
},

itemPrice: {
  fontSize: 11,
  color: MUTED,
  marginTop: 2,
},

itemTotal: {
  fontSize: 13,
  fontWeight: "800",
  color: TEXT,
  marginLeft: 8,
},

addressSection: {
  marginTop: 4,
},

addressLabel: {
  fontSize: 11,
  fontWeight: "800",
  color: "#000",
  textTransform: "uppercase",
  letterSpacing: 0.5,
  marginBottom: 2,
},

  orderAddress: {
    fontSize: 13,
    color: "#000",
    lineHeight: 19,
  },

  actionButton: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 3,
  },

  actionButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },
});