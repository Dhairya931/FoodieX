import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/axios";
import { Order } from "@food-delivery/types";
import { useStripe } from "@stripe/stripe-react-native";
import { useEffect, useState } from "react";
import { useOrderSocket } from "@/hooks/use-order-socket";

const STATUS_STEPS = [
  {key: 'CONFIRMED', label: 'Order Confirmed', icon:'✅'},
  {key: 'PREPARING', label: 'Being Prepared', icon:'👨‍🍳'},
  {key: 'READY', label: 'Ready for Pickup', icon:'📦'},
  {key: 'PICKED_UP', label: 'Driver Picked Up your order', icon:'🏍️'},
  {key: 'DELIVERED', label: 'Delivered', icon:'🎉'},
];

const STATUS_ORDER=[
  'CONFIRMED',
  'PREPARING',
  'READY',
  'PICKED_UP',
  'DELIVERED',
]

export default function OrderConfirmationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const orderUpdate = useOrderSocket(id ?? null);
  const {initPaymentSheet, presentPaymentSheet} = useStripe();
  const [paymentLoading, setPaymentLoading] = useState(false);

  useEffect(() =>{
    if(orderUpdate){
      queryClient.setQueryData(['order',id],(old:unknown)=>({
        ...(old as object),
        ...orderUpdate,
      }));
    }
  },[orderUpdate, id, queryClient]);

const {
  data: order,
  isLoading,
  refetch,
  isFetching,
} = useQuery<Order & { items: any[] }>({
  queryKey: ["order", id],
  queryFn: () => api.get<Order & {items: any[]}>(`/orders/${id}`).then((r)=>r.data),
  enabled: !!id,
});

  async function handlePayment() {
    if(!order) return;
    setPaymentLoading(true);

    try{
      const res = await api.post<{ clientSecret: string}>('/payments/intent',{
        orderId: order.id,
      });

      const {error: initError} = await initPaymentSheet({
        merchantDisplayName:'FoodieX',
        paymentIntentClientSecret: res.data.clientSecret,
      });

      if(initError){
        Alert.alert('Payment setup failed', initError.message);
        return;
      }

      const {error: paymentError} = await presentPaymentSheet();

      if(paymentError){
        Alert.alert('Payment Failed',paymentError.message);
        return;
      }

      let confirmed =false;
      for(let i=0; i<5;i++){
        await new Promise((r) => setTimeout(r,1000));
        const {data} = await refetch();
        if(data?.status === 'CONFIRMED'){
          confirmed =true;
          break;
        }
      }

      if(confirmed){
        Alert.alert('Payment Confirmed','Your order is being prepared.');
      }else{
        Alert.alert('Payment submitted', 'Your payment is being processed. Check your order status shortly.')
      }
    } catch(e:any){
      Alert.alert('Error',e?.response?.data?.message ?? 'Something went wrong');
    }finally{
      setPaymentLoading(false);
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={["top"]}
      >
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCard}>
            <ActivityIndicator
              size="large"
              color={PRIMARY}
            />
            <Text style={styles.loadingText}>
              Loading your order...
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={["top"]}
      >
        <View style={styles.centered}>
          <View style={styles.errorIconContainer}>
            <Text style={styles.errorIcon}>!</Text>
          </View>

          <Text style={styles.errorTitle}>
            Order not found
          </Text>

          <Text style={styles.errorDescription}>
            We couldn't find the order you're looking for.
          </Text>

          <Pressable
            style={styles.homeButton}
            onPress={() =>
              router.replace("/(customer)/(tabs)/(home)")
            }
          >
            <Text style={styles.homeButtonText}>
              Back to Home
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const currentIndex = STATUS_ORDER.indexOf(order?.status ?? '');

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.successSection}>
          <View style={styles.successIconContainer}>
            <Text style={styles.successIcon}>✓</Text>
          </View>

          <Text style={styles.heading}>
            {order?.status === 'CONFIRMED'? 'Order Confirmed!' :'Order Placed!'}
          </Text>

          <Text style={styles.subHeading}>
            {order?.status === 'CONFIRMED'? 'Toyr order is being prepared' :'Your order has been received'}
          </Text>
        </View>

        <View style={styles.orderCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>
              Order Details
            </Text>
<View
  style={[
    styles.statusBadge,
    order.status === "CANCELLED" && styles.statusCancelled,
    order.status === "PENDING" && styles.statusPending,
    order.status === "CONFIRMED" && styles.statusConfirmed,
    order.status === "PREPARING" && styles.statusPreparing,
    order.status === "READY" && styles.statusReady,
    order.status === "PICKED_UP" && styles.statusPickedUp,
    order.status === "DELIVERED" && styles.statusDelivered,
  ]}
>
  <View
    style={[
      styles.statusDot,
      order.status === "CANCELLED" && styles.dotCancelled,
      order.status === "PENDING" && styles.dotPending,
      order.status === "CONFIRMED" && styles.dotConfirmed,
      order.status === "PREPARING" && styles.dotPreparing,
      order.status === "READY" && styles.dotReady,
      order.status === "PICKED_UP" && styles.dotPickedUp,
      order.status === "DELIVERED" && styles.dotDelivered,
    ]}
  />

  <Text
    style={[
      styles.statusText,
      order.status === "CANCELLED" && styles.textCancelled,
      order.status === "PENDING" && styles.textPending,
      order.status === "CONFIRMED" && styles.textConfirmed,
      order.status === "PREPARING" && styles.textPreparing,
      order.status === "READY" && styles.textReady,
      order.status === "PICKED_UP" && styles.textPickedUp,
      order.status === "DELIVERED" && styles.textDelivered,
    ]}
  >
    {order.status}
  </Text>
</View>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Text>🧾</Text>
            </View>

            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>
                Order ID
              </Text>

              <Text style={styles.detailValue}>
                {order.id
                  .slice(0, 8)
                  .toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Text>💰</Text>
            </View>

            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>
                Total
              </Text>

              <Text style={styles.totalValue}>
                ₹{order.totalAmount}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Text>📍</Text>
            </View>

            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>
                Delivery To
              </Text>

              <Text style={styles.detailValue}>
                {order.deliveryAddress}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Text>🚴</Text>
            </View>

            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>
                Status
              </Text>

              <Text style={styles.statusValue}>
                {order.status}
              </Text>
            </View>
          </View>
        </View>

  {order?.status === "PENDING" && (
  <Pressable
    style={({ pressed }) => [
      styles.paymentButton,
      pressed && styles.paymentButtonPressed,
      paymentLoading && styles.paymentButtonDisabled,
    ]}
    onPress={() => {
      void handlePayment();
    }}
    disabled={paymentLoading}
  >
    {paymentLoading ? (
      <View style={styles.paymentButtonContent}>
        <ActivityIndicator
          color="#FFFFFF"
          size="small"
        />

        <Text style={styles.paymentButtonLoadingText}>
          Processing Payment...
        </Text>
      </View>
    ) : (
      <View style={styles.paymentButtonContent}>
        <View style={styles.paymentButtonIcon}>
          <Text style={styles.paymentButtonIconText}>
            ₹
          </Text>
        </View>

        <View style={styles.paymentButtonTextContainer}>
          <Text style={styles.paymentButtonTitle}>
            Complete Payment
          </Text>

          <Text style={styles.paymentButtonSubtitle}>
            Secure payment with Stripe
          </Text>
        </View>

        <View style={styles.paymentAmountContainer}>
          <Text style={styles.paymentAmountLabel}>
            TOTAL
          </Text>

          <Text style={styles.paymentButtonAmount}>
            ₹{order.totalAmount}
          </Text>
        </View>
      </View>
    )}
  </Pressable>
)}

 {order?.status === 'CANCELLED' ? (
            <View style={styles.cancelledBox}>
              <Text style={styles.cancelledText}>❌ Order Cancelled</Text>
            </View>
          ) : order?.status !== 'PENDING' ? (
            <View style={styles.tracker}>
              <Text style={styles.trackerTitle}>Order Progress</Text>
              {STATUS_STEPS.map((step, index) => {
                const isCompleted = index <= currentIndex;
                const isActive = index === currentIndex;
                return (
                  <View key={step.key} style={styles.step}>
                    <View style={styles.stepLeft}>
                      <View
                        style={[
                          styles.stepCircle,
                          isCompleted && styles.stepCircleCompleted,
                          isActive && styles.stepCircleActive,
                        ]}
                      >
                        <Text style={styles.stepIcon}>
                          {isCompleted ? step.icon : '○'}
                        </Text>
                      </View>
                      {index < STATUS_STEPS.length - 1 && (
                        <View
                          style={[
                            styles.stepLine,
                            isCompleted && styles.stepLineCompleted,
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        isActive && styles.stepLabelActive,
                        isCompleted && styles.stepLabelCompleted,
                      ]}
                    >
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}

        <Pressable
          style={({ pressed }) => [
            styles.homeButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() =>
            router.replace("/(customer)/(tabs)/(home)")
          }
        >
          <Text style={styles.homeButtonText}>
            Back to Home
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const TEXT = "#222222";
const MUTED = "#777777";
const BORDER = "#F2D9CF";
const LIGHT_ORANGE = "#FFF0E9";
const LIGHT_GREEN='#8fea92'
const GREEN = "#4CAF50";
const RED = "#F44336";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 35,
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },

  loadingCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingVertical: 35,
    paddingHorizontal: 25,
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
    color: MUTED,
    fontWeight: "600",
  },


  successSection: {
    alignItems: "center",
    marginBottom: 22,
    paddingTop: 5,
  },

  successIconContainer: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: LIGHT_ORANGE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "#FFD2C1",
    shadowColor: PRIMARY,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 4,
  },

  successIcon: {
    fontSize: 42,
    fontWeight: "900",
    color: PRIMARY,
  },

  heading: {
    fontSize: 28,
    fontWeight: "900",
    color: TEXT,
    textAlign: "center",
    marginBottom: 6,
  },

  subHeading: {
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 20,
  },

  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 5,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: TEXT,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF8ED",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D4F0DA",
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: GREEN,
    marginRight: 6,
  },

  statusText: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  divider: {
    height: 1,
    backgroundColor: "#F4E9E4",
    marginVertical: 17,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  detailIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: LIGHT_ORANGE,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#FFDCCF",
  },

  detailContent: {
    flex: 1,
    minWidth: 0,
  },

  detailLabel: {
    fontSize: 11,
    color: MUTED,
    marginBottom: 4,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  detailValue: {
    fontSize: 15,
    fontWeight: "700",
    color: TEXT,
  },

  totalValue: {
    fontSize: 19,
    fontWeight: "900",
    color: PRIMARY,
  },

  statusValue: {
    fontSize: 15,
    fontWeight: "900",
    color: GREEN,
  },

  /* Payment */

  paymentButton: {
    backgroundColor: PRIMARY,
    borderRadius: 22,
    padding: 14,
    marginTop: 18,
    shadowColor: PRIMARY,
    shadowOpacity: 0.30,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 8,
  },

  paymentButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },

  paymentButtonDisabled: {
    backgroundColor: "#FFAE91",
    shadowOpacity: 0,
    elevation: 0,
  },

  paymentButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
  },

  paymentButtonIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  paymentButtonIconText: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
  },

  paymentButtonTextContainer: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
  },

  paymentButtonTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 3,
  },

  paymentButtonSubtitle: {
    color: "#FFEDE5",
    fontSize: 11,
    fontWeight: "500",
  },

  paymentAmountContainer: {
    alignItems: "flex-end",
    marginLeft: 8,
  },

  paymentAmountLabel: {
    color: "#FFEDE5",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginBottom: 2,
  },

  paymentButtonAmount: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },

  paymentButtonLoadingText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    marginLeft: 11,
  },

  /* Order Tracker */

  tracker: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    marginTop: 18,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 4,
  },

  trackerTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: TEXT,
    marginBottom: 20,
  },

  step: {
    flexDirection: "row",
    minHeight: 65,
  },

  stepLeft: {
    width: 44,
    alignItems: "center",
    position: "relative",
  },

  stepCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F7F3F1",
    borderWidth: 1,
    borderColor: "#E9DDD8",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },

  stepCircleCompleted: {
    backgroundColor: LIGHT_GREEN,
    borderColor: "#56ca96",
  },

  stepCircleActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,

    shadowColor: PRIMARY,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 4,
  },

  stepIcon: {
    fontSize: 16,
  },

  stepLine: {
    position: "absolute",
    top: 38,
    width: 2,
    height: 30,
    backgroundColor: "#E9DDD8",
  },

  stepLineCompleted: {
    backgroundColor: PRIMARY,
  },

  stepLabel: {
    flex: 1,
    fontSize: 14,
    color: "#AAAAAA",
    fontWeight: "600",
    marginLeft: 12,
    paddingTop: 9,
    lineHeight: 19,
  },

  stepLabelCompleted: {
    color: TEXT,
    fontWeight: "700",
  },

  stepLabelActive: {
    color: PRIMARY,
    fontWeight: "900",
  },

  /* Cancelled */

  cancelledBox: {
    backgroundColor: "#FFF0F0",
    borderRadius: 18,
    paddingVertical: 17,
    paddingHorizontal: 18,
    marginTop: 18,
    borderWidth: 1,
    borderColor: "#FFD4D4",
    alignItems: "center",
  },

  cancelledText: {
    color: RED,
    fontSize: 15,
    fontWeight: "800",
  },

  homeButton: {
    backgroundColor: PRIMARY,
    borderRadius: 18,
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    shadowColor: PRIMARY,
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 7,
    },
    elevation: 7,
  },

  homeButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },

  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  errorIconContainer: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: "#FFE5E0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#FFD0C7",
  },

  errorIcon: {
    fontSize: 30,
    fontWeight: "900",
    color: RED,
  },

  errorTitle: {
    fontSize: 23,
    fontWeight: "900",
    color: TEXT,
    marginBottom: 7,
  },

  errorDescription: {
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 20,
  },
  statusPending: {
  backgroundColor: "#FFF4E5",
  borderColor: "#FFE0B2",
},

statusConfirmed: {
  backgroundColor: "#EAF3FF",
  borderColor: "#CFE2FF",
},

statusPreparing: {
  backgroundColor: "#FFF4E5",
  borderColor: "#FFE0B2",
},

statusReady: {
  backgroundColor: "#EAF8ED",
  borderColor: "#D4F0DA",
},

statusPickedUp: {
  backgroundColor: "#F2EBFF",
  borderColor: "#E2D4FF",
},

statusDelivered: {
  backgroundColor: "#F0F1F3",
  borderColor: "#DEE0E4",
},

statusCancelled: {
  backgroundColor: "#FFF0F0",
  borderColor: "#FFD4D4",
},

dotPending: {
  backgroundColor: "#F59E0B",
},

dotConfirmed: {
  backgroundColor: "#3B82F6",
},

dotPreparing: {
  backgroundColor: "#F59E0B",
},

dotReady: {
  backgroundColor: GREEN,
},

dotPickedUp: {
  backgroundColor: "#8B5CF6",
},

dotDelivered: {
  backgroundColor: "#6B7280",
},

dotCancelled: {
  backgroundColor: RED,
},

textPending: {
  color: "#D97706",
},

textConfirmed: {
  color: "#2563EB",
},

textPreparing: {
  color: "#D97706",
},

textReady: {
  color: "#388E3C",
},

textPickedUp: {
  color: "#7C3AED",
},

textDelivered: {
  color: "#4B5563",
},

textCancelled: {
  color: RED,
},
});