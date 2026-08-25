import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { api } from "@/lib/axios";
import { useCartStore } from "@/store/cart-store";

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const TEXT = "#222222";
const MUTED = "#777777";
const LIGHT_TEXT = "#999999";
const BORDER = "#F2D9CF";
const LIGHT_ORANGE = "#FFF0E9";
const RED = "#EF4444";

export default function CartScreen() {
  const {
    items,
    restaurantId,
    restaurantName,
    incrementItem,
    decrementItem,
    clearCart,
  } = useCartStore();

  const [deliveryAddress, setDeliveryAddress] =
    useState("");

  const itemCount = items.reduce(
    (sum, i) => sum + i.quantity,
    0
  );

  const cartTotal = items.reduce(
    (sum, i) =>
      sum + parseFloat(i.price) * i.quantity,
    0
  );

 const {
  mutate: placeOrder,
  isPending,
} = useMutation({
  mutationFn: async () => {
    const payload = {
      restaurantId,
      deliveryAddress: deliveryAddress.trim(),
      items: items.map((i) => ({
        menuItemId: i.id,
        quantity: String(i.quantity),
      })),
    };

    const response = await api.post("/orders", payload);

    return response;
  },

  onSuccess: (res) => {
    clearCart();
    router.push(`/(customer)/order/${res.data.id}`);
  },

  onError: (e: any) => {
    console.log("PLACE ORDER ERROR:", e?.response?.data);

    const message = e?.response?.data?.message;

    const errorMessage = Array.isArray(message)
      ? message.join("\n")
      : typeof message === "string"
        ? message
        : "Could not place order";

    Alert.alert("Order Failed", errorMessage);
  },
});

  function handlePlaceOrder() {
    if (items.length === 0) {
      return Alert.alert("Your cart is empty");
    }

    if (!deliveryAddress.trim()) {
      return Alert.alert(
        "Please enter your delivery address"
      );
    }

    placeOrder();
  }

  if (items.length === 0) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={["top"]}
      >
        <View style={styles.centered}>
          <View style={styles.emptyIconContainer}>
            <Text style={styles.emptyIcon}>🛒</Text>
          </View>

          <Text style={styles.emptyTitle}>
            Your cart is empty
          </Text>

          <Text style={styles.emptyDescription}>
            Add some delicious food to your cart
            and come back here.
          </Text>

          <Pressable
            style={styles.browseButton}
            onPress={() =>
              router.push(
                "/(customer)/(tabs)/(home)"
              )
            }
          >
            <Text style={styles.browseButtonText}>
              Browse Restaurants
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top"]}
    >
      <View style={styles.header}>
        <Text style={styles.heading}>Your Cart</Text>

        <View style={styles.restaurantRow}>
          <View style={styles.restaurantIcon}>
            <Text style={styles.restaurantIconText}>
              🍝
            </Text>
          </View>

          <View style={styles.restaurantInfo}>
            <Text style={styles.restaurantLabel}>
              Ordering from
            </Text>

            <Text
              style={styles.restaurantName}
              numberOfLines={1}
            >
              {restaurantName}
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        data={items}
        extraData={items}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.cartItem}>
            {item.imageUrl ? (
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.itemImage}
                resizeMode="cover"
              />
            ) : (
              <View
                style={styles.itemImagePlaceholder}
              >
                <Text style={styles.placeholderIcon}>
                  🍽️
                </Text>
              </View>
            )}

            <View style={styles.itemInfo}>
              <Text
                style={styles.itemName}
                numberOfLines={2}
              >
                {item.name}
              </Text>

              <Text style={styles.itemUnitPrice}>
                ₹{parseFloat(item.price).toFixed(2)} each
              </Text>

              <Text style={styles.itemPrice}>
                ₹
                {(
                  parseFloat(item.price) *
                  item.quantity
                ).toFixed(2)}
              </Text>
            </View>

            <View style={styles.qtyControls}>
              <Pressable
                style={({ pressed }) => [
                  styles.qtyButton,
                  pressed &&
                    styles.qtyButtonPressed,
                ]}
                onPress={() =>
                  decrementItem(item.id)
                }
              >
                <Text style={styles.qtyButtonText}>
                  −
                </Text>
              </Pressable>

              <Text style={styles.qtyCount}>
                {item.quantity}
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.qtyButton,
                  pressed &&
                    styles.qtyButtonPressed,
                ]}
                onPress={() =>
                  incrementItem(item.id)
                }
              >
                <Text style={styles.qtyButtonText}>
                  +
                </Text>
              </Pressable>
            </View>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.footer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Delivery Address
              </Text>

              <Text style={styles.requiredText}>
                Required
              </Text>
            </View>

            <TextInput
              style={styles.addressInput}
              placeholder="Enter your delivery address"
              placeholderTextColor="#999"
              value={deliveryAddress}
              onChangeText={setDeliveryAddress}
              multiline
              textAlignVertical="top"
            />

            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>
                Order Summary
              </Text>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  Items
                </Text>

                <Text style={styles.summaryValue}>
                  {itemCount}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  Total
                </Text>

                <Text style={styles.totalAmount}>
                  ₹{cartTotal.toFixed(2)}
                </Text>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.orderButton,
                isPending &&
                  styles.disabledButton,
                pressed &&
                  !isPending &&
                  styles.orderButtonPressed,
              ]}
              onPress={handlePlaceOrder}
              disabled={isPending}
            >
              {isPending ? (
                <View style={styles.centered}>
                <ActivityIndicator color="#fff" />
                </View>
              ) : (
                <>
                  <Text style={styles.orderButtonText}>
                    Place Order
                  </Text>

                  <Text style={styles.orderButtonAmount}>
                    ₹{cartTotal.toFixed(2)}
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={styles.clearButton}
              onPress={() => {
                Alert.alert(
                  "Clear cart?",
                  "Remove all items from your cart?",
                  [
                    {
                      text: "Cancel",
                      style: "cancel",
                    },
                    {
                      text: "Clear",
                      style: "destructive",
                      onPress: clearCart,
                    },
                  ]
                );
              }}
            >
              <Text style={styles.clearText}>
                Clear cart
              </Text>
            </Pressable>
          </View>
        }
      />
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
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },

  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 14,
  },

  restaurantRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 12,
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

  restaurantIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: LIGHT_ORANGE,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  restaurantIconText: {
    fontSize: 22,
  },

  restaurantInfo: {
    flex: 1,
  },

  restaurantLabel: {
    fontSize: 12,
    color: LIGHT_TEXT,
    marginBottom: 2,
  },

  restaurantName: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT,
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },

  cartItem: {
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
    gap: 11,
  },

  itemImage: {
    width: 70,
    height: 70,
    borderRadius: 14,
    backgroundColor: "#FFF0E9",
  },

  itemImagePlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 14,
    backgroundColor: LIGHT_ORANGE,
    alignItems: "center",
    justifyContent: "center",
  },

  placeholderIcon: {
    fontSize: 28,
  },

  itemInfo: {
    flex: 1,
  },

  itemName: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT,
    marginBottom: 3,
  },

  itemUnitPrice: {
    fontSize: 12,
    color: LIGHT_TEXT,
    marginBottom: 3,
  },

  itemPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: PRIMARY,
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
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
  },

  qtyButtonPressed: {
    opacity: 0.75,
  },

  qtyButtonText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 22,
  },

  qtyCount: {
    minWidth: 22,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "800",
    color: TEXT,
  },

  footer: {
    paddingTop: 10,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 9,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: TEXT,
  },

  requiredText: {
    fontSize: 12,
    color: PRIMARY,
    fontWeight: "600",
    backgroundColor: LIGHT_ORANGE,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },

  addressInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 17,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: TEXT,
    minHeight: 95,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 2,
  },

  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    marginTop: 18,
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

  summaryTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 14,
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  summaryLabel: {
    fontSize: 14,
    color: MUTED,
  },

  summaryValue: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT,
  },

  summaryDivider: {
    height: 1,
    backgroundColor: "#F2E8E3",
    marginVertical: 13,
  },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  totalLabel: {
    fontSize: 18,
    fontWeight: "800",
    color: TEXT,
  },

  totalAmount: {
    fontSize: 23,
    fontWeight: "800",
    color: PRIMARY,
  },

  orderButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: PRIMARY,
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 17,
    marginTop: 18,
    shadowColor: PRIMARY,
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 7,
    },
    elevation: 7,
  },

  orderButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },

  disabledButton: {
    backgroundColor: "#FFAE91",
  },

  orderButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },

  orderButtonAmount: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  clearButton: {
    alignItems: "center",
    paddingVertical: 15,
    marginTop: 2,
  },

  clearText: {
    color: RED,
    fontSize: 14,
    fontWeight: "600",
  },

  emptyIconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: LIGHT_ORANGE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  emptyIcon: {
    fontSize: 42,
  },

  emptyTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 8,
  },

  emptyDescription: {
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 24,
    maxWidth: 290,
  },

  browseButton: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 24,
    paddingVertical: 15,
    borderRadius: 16,
    shadowColor: PRIMARY,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 6,
  },

  browseButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 15,
  },
});