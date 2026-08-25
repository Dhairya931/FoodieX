import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { io, Socket } from "socket.io-client";
import { api } from "@/lib/axios";
import { useAuth } from "@/context/auth-context";
import { Order } from "@food-delivery/types";

let socket: Socket | null = null;

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const TEXT = "#222222";
const MUTED = "#777777";
const BORDER = "#F2D9CF";
const LIGHT_ORANGE = "#FFF0E9";
const GREEN = "#22C55E";
const RED = "#EF4444";

export default function DriverHomeScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [incomingOrder, setIncomingOrder] = useState<Order | null>(null);

  const { data: status, isLoading } = useQuery<{
    isOnline: boolean;
  }>({
    queryKey: ["driver-status"],
    queryFn: () =>
      api
        .get<{ isOnline: boolean }>("/driver/status")
        .then((r) => r.data),
  });

  const { mutate: toggleOnline, isPending: toggling } = useMutation({
    mutationFn: () => api.patch("/driver/online"),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["driver-status"],
      }),
  });

  const { mutate: declineOrder } = useMutation({
    mutationFn: (orderId: string) =>
      api.post(`/driver/orders/${orderId}/decline`),

    onSuccess: () => setIncomingOrder(null),

    onError: (e: any) =>
      Alert.alert(
        "Error",
        e?.response?.data?.message ?? "Something went wrong"
      ),
  });

 const { mutate: acceptOrder } = useMutation({
    mutationFn: (orderId: string) =>
        api.patch(`/driver/orders/${orderId}/accept`),

    onSuccess: () => {
        setIncomingOrder(null);

        queryClient.invalidateQueries({
            queryKey: ['driver-active-orders'],
        });
    },

    onError: (e: any) =>
        Alert.alert(
            'Error',
            e?.response?.data?.message ?? 'Something went wrong',
        ),
});

  useEffect(() => {
    if (!user?.id) return;

    socket = io(`${process.env.EXPO_PUBLIC_SERVER_URL}/orders`, {
      transports: ["websocket"],
    });

    socket.emit("join:driver", user.id);

    socket.on("driver:assigned", (order: Order) => {
      setIncomingOrder(order);
    });

    return () => {
      socket?.disconnect();
      socket = null;
    };
  }, [user?.id]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={PRIMARY} />
            <Text style={styles.loadingText}>
              Loading driver dashboard...
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const isOnline = status?.isOnline ?? false;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>Welcome back</Text>

            <Text style={styles.driverName}>
              {user?.firstName ?? "Driver"} 👋
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              isOnline
                ? styles.statusPillOnline
                : styles.statusPillOffline,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                isOnline
                  ? styles.statusDotOnline
                  : styles.statusDotOffline,
              ]}
            />

            <Text
              style={[
                styles.statusPillText,
                isOnline
                  ? styles.statusTextOnline
                  : styles.statusTextOffline,
              ]}
            >
              {isOnline ? "ONLINE" : "OFFLINE"}
            </Text>
          </View>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusIconContainer}>
            <Text style={styles.statusIcon}>🏍️</Text>
          </View>

          <View style={styles.statusInfo}>
            <Text style={styles.statusTitle}>
              {isOnline ? "You are Online" : "You are Offline"}
            </Text>

            <Text style={styles.statusDescription}>
              {isOnline
                ? "You will receive new delivery requests."
                : "Go online to start receiving delivery requests."}
            </Text>
          </View>

          <Switch
            value={isOnline}
            onValueChange={() => {
              toggleOnline();
            }}
            disabled={toggling}
            trackColor={{
              false: "#FECACA",
              true: "#86EFAC",
            }}
            thumbColor={isOnline ? GREEN : RED}
          />
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <Text style={styles.infoIcon}>📦</Text>
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Ready for deliveries</Text>

            <Text style={styles.infoDescription}>
              {isOnline
                ? "Stay online and we'll notify you when a new delivery is available."
                : "Turn on your availability to receive delivery requests."}
            </Text>
          </View>
        </View>
      </View>

      <Modal visible={!!incomingOrder} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.deliveryIconContainer}>
                <Text style={styles.deliveryIcon}>🏍️</Text>
              </View>

              <View style={styles.modalHeaderContent}>
                <Text style={styles.modalTitle}>
                  New Delivery Request
                </Text>

                <Text style={styles.modalSubtitle}>
                  A new order is waiting for delivery
                </Text>
              </View>
            </View>

            <View style={styles.orderCard}>
              <View style={styles.orderRow}>
                <View style={styles.orderIconBox}>
                  <Text>🧾</Text>
                </View>

                <View style={styles.orderContent}>
                  <Text style={styles.orderLabel}>ORDER ID</Text>

                  <Text style={styles.orderValue}>
                    #{incomingOrder?.id.slice(0, 8).toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.orderRow}>
                <View style={styles.orderIconBox}>
                  <Text>📍</Text>
                </View>

                <View style={styles.orderContent}>
                  <Text style={styles.orderLabel}>DELIVER TO</Text>

                  <Text style={styles.addressValue}>
                    {incomingOrder?.deliveryAddress}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.orderRow}>
                <View style={styles.orderIconBox}>
                  <Text>💰</Text>
                </View>

                <View style={styles.orderContent}>
                  <Text style={styles.orderLabel}>ORDER TOTAL</Text>

                  <Text style={styles.totalValue}>
                    ₹{incomingOrder?.totalAmount}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.actions}>
              <Pressable
                style={({ pressed }) => [
                  styles.declineButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => {
                  if (incomingOrder) {
                    declineOrder(incomingOrder.id);
                  }
                }}
              >
                <Text style={styles.declineButtonText}>Decline</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.acceptButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => {
                  if (incomingOrder) {
                    acceptOrder(incomingOrder.id);
                  }
                }}
              >
                <Text style={styles.acceptButtonText}>
                  Accept Order
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  loadingCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingVertical: 35,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 5,
  },

  loadingText: {
    marginTop: 15,
    fontSize: 15,
    fontWeight: "600",
    color: MUTED,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },

  welcomeText: {
    fontSize: 13,
    color: MUTED,
    marginBottom: 4,
  },

  driverName: {
    fontSize: 26,
    fontWeight: "900",
    color: TEXT,
  },

  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },

  statusPillOnline: {
    backgroundColor: "#EAF8ED",
    borderColor: "#D4F0DA",
  },

  statusPillOffline: {
    backgroundColor: "#FFF0F0",
    borderColor: "#FFD4D4",
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },

  statusDotOnline: {
    backgroundColor: GREEN,
  },

  statusDotOffline: {
    backgroundColor: RED,
  },

  statusPillText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.7,
  },

  statusTextOnline: {
    color: "#388E3C",
  },

  statusTextOffline: {
    color: RED,
  },

  statusCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 4,
  },

  statusIconContainer: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: LIGHT_ORANGE,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    borderWidth: 1,
    borderColor: "#FFDCCF",
  },

  statusIcon: {
    fontSize: 26,
  },

  statusInfo: {
    flex: 1,
    paddingRight: 8,
  },

  statusTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: TEXT,
    marginBottom: 4,
  },

  statusDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: MUTED,
  },

  infoCard: {
    marginTop: 18,
    backgroundColor: LIGHT_ORANGE,
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#FFDCCF",
  },

  infoIconContainer: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 13,
  },

  infoIcon: {
    fontSize: 21,
  },

  infoContent: {
    flex: 1,
  },

  infoTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: TEXT,
    marginBottom: 4,
  },

  infoDescription: {
    fontSize: 12,
    color: MUTED,
    lineHeight: 18,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },

  modalContainer: {
    backgroundColor: BACKGROUND,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: {
      width: 0,
      height: -5,
    },
    elevation: 15,
  },

  modalHandle: {
    width: 46,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#D8C8C1",
    alignSelf: "center",
    marginBottom: 22,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },

  deliveryIconContainer: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: LIGHT_ORANGE,
    borderWidth: 1,
    borderColor: "#FFD2C1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },

  deliveryIcon: {
    fontSize: 29,
  },

  modalHeaderContent: {
    flex: 1,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "900",
    color: TEXT,
    marginBottom: 4,
  },

  modalSubtitle: {
    fontSize: 12,
    color: MUTED,
  },

  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: BORDER,
  },

  orderRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  orderIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: LIGHT_ORANGE,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 13,
    borderWidth: 1,
    borderColor: "#FFDCCF",
  },

  orderContent: {
    flex: 1,
  },

  orderLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: MUTED,
    letterSpacing: 0.7,
    marginBottom: 4,
  },

  orderValue: {
    fontSize: 16,
    fontWeight: "900",
    color: TEXT,
  },

  addressValue: {
    fontSize: 14,
    fontWeight: "600",
    color: TEXT,
    lineHeight: 20,
  },

  totalValue: {
    fontSize: 20,
    fontWeight: "900",
    color: PRIMARY,
  },

  divider: {
    height: 1,
    backgroundColor: "#F4E9E4",
    marginVertical: 16,
  },

  actions: {
    flexDirection: "row",
    marginTop: 22,
    gap: 12,
  },

  declineButton: {
    flex: 1,
    height: 54,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFF0F0",
    borderWidth: 1,
    borderColor: "#FFD4D4",
  },

  declineButtonText: {
    fontSize: 15,
    fontWeight: "900",
    color: RED,
  },

  acceptButton: {
    flex: 1.4,
    height: 54,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: PRIMARY,
    shadowColor: PRIMARY,
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 5,
  },

  acceptButtonText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});