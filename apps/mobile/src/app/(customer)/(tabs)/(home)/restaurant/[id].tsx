import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/axios';
import { useCartStore } from '@/store/cart-store';
import { MenuCategory, MenuItem, Restaurant } from '@food-delivery/types';

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addItem, restaurantId, clearCart, items } = useCartStore();

  const { data: restaurant, isLoading: loadingRestaurant } =
    useQuery<Restaurant>({
      queryKey: ['restaurant', id],
      queryFn: () =>
        api.get<Restaurant>(`/restaurants/${id}`).then((r) => r.data),
      enabled: !!id,
    });

  const { data: categories = [] } = useQuery<MenuCategory[]>({
    queryKey: ['categories', id],
    queryFn: () =>
      api.get<MenuCategory[]>(`/menu/categories/${id}`).then((r) => r.data),
    enabled: !!id,
  });

  const { data: menuItems = [] } = useQuery<MenuItem[]>({
    queryKey: ['menu-items', id],
    queryFn: () => api.get<MenuItem[]>(`/menu/items/${id}`).then((r) => r.data),
    enabled: !!id,
  });

  function handleAddItem(item: MenuItem) {
    if (!restaurant) return;

    if (restaurantId && restaurantId !== item.restaurantId) {
      Alert.alert(
        'Start new cart?',
        `Your cart has items from ${useCartStore.getState().restaurantName}. Clear cart and add from ${restaurant.name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear & Add',
            style: 'destructive',
            onPress: () => {
              clearCart();
              addItem({
                id: item.id,
                name: item.name,
                price: item.price,
                imageUrl: item.imageUrl,
                restaurantId: item.restaurantId,
                restaurantName: restaurant.name,
              });
            },
          },
        ],
      );
      return;
    }

    addItem({
      id: item.id,
      name: item.name,
      price: item.price,
      imageUrl: item.imageUrl,
      restaurantId: item.restaurantId,
      restaurantName: restaurant.name,
    });
  }

  function getItemQuantity(itemId: string) {
    return items.find((i) => i.id === itemId)?.quantity ?? 0;
  }

  if (loadingRestaurant) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#FF6B35" />
        </View>
      </SafeAreaView>
    );
  }

  if (!restaurant) return null;

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
    showsVerticalScrollIndicator={false}
    >
        {restaurant.imageUrl ? (
          <Image
            source={{ uri: restaurant.imageUrl }}
            style={styles.heroImage}
          />
        ) : (
          <View style={styles.heroPlaceholder} />
        )}

        <View style={styles.infoSection}>
          <Text style={styles.name}>{restaurant.name}</Text>
          <Text style={styles.cuisine}>{restaurant.cuisineType}</Text>
          {restaurant.description ? (
            <Text style={styles.description}>{restaurant.description}</Text>
          ) : null}
          <View style={styles.meta}>
            <Text style={styles.rating}>⭐ {restaurant.rating}</Text>
            <Text style={styles.address}>{restaurant.address}</Text>
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuHeading}>Menu</Text>

          {categories.map((category) => {
            const categoryItems = menuItems.filter(
              (i) => i.categoryId === category.id && i.isAvailable,
            );

            if (categoryItems.length === 0) return null;

            return (
              <View key={category.id} style={styles.categoryBlock}>
                <Text style={styles.categoryName}>{category.name}</Text>

                {categoryItems.map((item) => {
                  const qty = getItemQuantity(item.id);
                  return (
                    <View key={item.id} style={styles.itemRow}>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        {item.description ? (
                          <Text
                            style={styles.itemDescription}
                            numberOfLines={2}
                          >
                            {item.description}
                          </Text>
                        ) : null}
                        <Text style={styles.itemPrice}>₹{item.price}</Text>
                      </View>

                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={styles.itemImage}
                        />
                      ) : null}

                      {qty > 0 ? (
                        <View style={styles.qtyControls}>
                          <Pressable
                            style={styles.qtyButton}
                            onPress={() =>
                              useCartStore.getState().decrementItem(item.id)
                            }
                          >
                            <Text style={styles.qtyButtonText}>−</Text>
                          </Pressable>
                          <Text style={styles.qtyCount}>{qty}</Text>
                          <Pressable
                            style={styles.qtyButton}
                            onPress={() => handleAddItem(item)}
                          >
                            <Text style={styles.qtyButtonText}>+</Text>
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          style={styles.addButton}
                          onPress={() => handleAddItem(item)}
                        >
                          <Text style={styles.addButtonText}>Add</Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const TEXT = "#222222";
const MUTED = "#777777";
const LIGHT_TEXT = "#999999";
const BORDER = "#F2D9CF";
const LIGHT_ORANGE = "#FFF0E9";
const GREEN = "#4CAF50";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BACKGROUND,
  },
  scrollContent: {
  paddingTop: 0,
},

  heroImage: {
    width: "100%",
    height: 240,
    backgroundColor: "#F7EDE8",
  },

  heroPlaceholder: {
    width: "100%",
    height: 240,
    backgroundColor: "#FFF0E9",
    alignItems: "center",
    justifyContent: "center",
  },

  infoSection: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  name: {
    fontSize: 28,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 5,
  },

  cuisine: {
    fontSize: 15,
    color: PRIMARY,
    fontWeight: "600",
    marginBottom: 9,
  },

  description: {
    fontSize: 14,
    color: MUTED,
    lineHeight: 21,
    marginBottom: 15,
  },

  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  rating: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT,
    backgroundColor: "#FFF5F0",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },

  address: {
    flex: 1,
    fontSize: 13,
    color: MUTED,
    lineHeight: 18,
  },

  menuSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },

  menuHeading: {
    fontSize: 24,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 20,
  },

  categoryBlock: {
    marginBottom: 25,
  },

  categoryName: {
    fontSize: 18,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 12,
    paddingLeft: 12,
    borderLeftWidth: 4,
    borderLeftColor: PRIMARY,
  },

  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.045,
    shadowRadius: 7,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 2,
    gap: 12,
  },

  itemInfo: {
    flex: 1,
    justifyContent: "center",
  },

  itemName: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT,
    marginBottom: 4,
  },

  itemDescription: {
    fontSize: 13,
    color: MUTED,
    lineHeight: 18,
    marginBottom: 6,
  },

  itemPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: PRIMARY,
  },

  itemImage: {
    width: 82,
    height: 82,
    borderRadius: 14,
    backgroundColor: "#FFF0E9",
  },

  addButton: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    minWidth: 62,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: PRIMARY,
    shadowOpacity: 0.22,
    shadowRadius: 7,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 4,
  },

  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },

  qtyControls: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: LIGHT_ORANGE,
    borderRadius: 13,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 5,
  },

  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
  },

  qtyButtonText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 22,
  },

  qtyCount: {
    fontSize: 15,
    fontWeight: "800",
    color: TEXT,
    minWidth: 22,
    textAlign: "center",
  },
});