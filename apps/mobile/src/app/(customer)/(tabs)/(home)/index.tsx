import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import { api } from "@/lib/axios";
import { Restaurant } from "@food-delivery/types";
import { useDebounce } from "@/hooks/use-debounce";

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const TEXT = "#222";
const MUTED = "#777";
const BORDER = "#F2D9CF";
const GREEN = "#4CAF50";
const RED = "#F44336";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const HORIZONTAL_PADDING = 20;
const BANNER_WIDTH =SCREEN_WIDTH

const BANNER_HEIGHT = Math.round(
  SCREEN_WIDTH * 0.48
);

const banners = [
  {
    id: "1",
    image: require("@/assets/images/banner1.png"),
  },
  {
    id: "2",
    image: require("@/assets/images/banner2.png"),
  },
  {
    id: "3",
    image: require("@/assets/images/banner3.png"),
  },
];

export default function CustomerHomeScreen() {
  const [search, setSearch] = useState("");
  const [activeBanner, setActiveBanner] = useState(0);

  const debounceSearch = useDebounce(search, 400);

  const bannerListRef =
    useRef<FlatList>(null);

  const {
    data: restaurants = [],
    isLoading,
  } = useQuery<Restaurant[]>({
    queryKey: ["restaurants", debounceSearch],

    queryFn: () =>
      api
        .get<Restaurant[]>("/restaurants", {
          params: debounceSearch
            ? { search: debounceSearch }
            : undefined,
        })
        .then((r) => r.data),
  });

  useEffect(() => {
    if (banners.length <= 1) {
      return;
    }

    const interval = setInterval(() => {
      setActiveBanner((current) => {
        const next =
          current + 1 >= banners.length
            ? 0
            : current + 1;

        bannerListRef.current?.scrollToIndex({
          index: next,
          animated: true,
        });

        return next;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  function handleBannerScroll(
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) {
    const offsetX =
      event.nativeEvent.contentOffset.x;

    const index = Math.round(
      offsetX / BANNER_WIDTH
    );

    if (
      index >= 0 &&
      index < banners.length
    ) {
      setActiveBanner(index);
    }
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top"]}
    >

      <View style={styles.header}>
        <Text style={styles.heading}>
          What are you craving?
        </Text>

        <Text style={styles.subHeading}>
          Find your favorite food near you.
        </Text>
      </View>

      <View style={styles.searchWrapper}>
        <Text style={styles.searchIcon}>
          ⌕
        </Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Search restaurants or cuisine..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
      </View>
<FlatList
  data={restaurants}
  keyExtractor={(item) => item.id}
  showsVerticalScrollIndicator={false}
  contentContainerStyle={styles.listContent}
  ListHeaderComponent={
    <>

      <View style={styles.carouselSection}>
        <FlatList
          ref={bannerListRef}
          data={banners}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          decelerationRate="fast"
          keyExtractor={(item) => item.id}
          onMomentumScrollEnd={handleBannerScroll}
          getItemLayout={(_, index) => ({
            length: BANNER_WIDTH,
            offset: BANNER_WIDTH * index,
            index,
          })}
          renderItem={({ item }) => (
            <View
              style={[
                styles.bannerCard,
                {
                  width: BANNER_WIDTH,
                  height: BANNER_HEIGHT,
                },
              ]}
            >
              <Image
                source={item.image}
                style={styles.bannerImage}
                resizeMode="cover"
              />
            </View>
          )}
        />

        <View style={styles.pagination}>
          {banners.map((_, index) => (
            <View
              key={index}
              style={[
                styles.paginationDot,
                index === activeBanner &&
                  styles.paginationDotActive,
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.restaurantSectionHeader}>
        <Text style={styles.sectionTitle}>
          Restaurants near you
        </Text>

        {restaurants.length > 0 && (
          <Text style={styles.restaurantCount}>
            {restaurants.length} found
          </Text>
        )}
      </View>
    </>
  }
  ListEmptyComponent={
    !isLoading ? (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconContainer}>
          <Text style={styles.emptyIcon}>
            🍽️
          </Text>
        </View>

        <Text style={styles.emptyTitle}>
          No restaurants found
        </Text>

        <Text style={styles.emptyText}>
          Try searching for another restaurant
          or cuisine.
        </Text>
      </View>
    ) : null
  }
  ListFooterComponent={
    isLoading ? (
      <View style={styles.centered}>
        <ActivityIndicator
          size="large"
          color={PRIMARY}
        />
      </View>
    ) : null
  }
  renderItem={({ item }) => (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={() =>
        router.push(
          `/(customer)/(tabs)/(home)/restaurant/${item.id}`
        )
      }
    >
      {item.imageUrl ? (
        <Image
          source={{
            uri: item.imageUrl,
          }}
          style={styles.cardImage}
          resizeMode="cover"
        />
      ) : (
        <View
          style={styles.cardImagePlaceholder}
        >
          <Text style={styles.placeholderIcon}>
            🍽️
          </Text>
        </View>
      )}

      <View style={styles.cardBody}>
        <Text
          style={styles.cardName}
          numberOfLines={1}
        >
          {item.name}
        </Text>

        <Text
          style={styles.cardCuisine}
          numberOfLines={1}
        >
          {item.cuisineType}
        </Text>

        <View style={styles.cardMeta}>
          <View style={styles.ratingContainer}>
            <Text style={styles.star}>
              ★
            </Text>

            <Text style={styles.cardRating}>
              {item.rating ?? "0.00"}
            </Text>
          </View>

          <View
            style={[
              styles.openBadge,
              item.isOpen
                ? styles.openBadgeActive
                : styles.openBadgeClosed,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                item.isOpen
                  ? styles.statusDotOpen
                  : styles.statusDotClosed,
              ]}
            />

            <Text
              style={[
                styles.openBadgeText,
                item.isOpen
                  ? styles.openText
                  : styles.closedText,
              ]}
            >
              {item.isOpen ? "Open" : "Closed"}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  )}
/>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  header: {
    paddingHorizontal:
      HORIZONTAL_PADDING,
    paddingTop: 12,
    paddingBottom: 18,
  },

  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: TEXT,
    letterSpacing: -0.5,
  },

  subHeading: {
    fontSize: 15,
    color: MUTED,
    marginTop: 6,
  },

  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal:
      HORIZONTAL_PADDING,
    marginBottom: 18,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 3,
  },

  searchIcon: {
    fontSize: 28,
    color: PRIMARY,
    marginRight: 8,
    marginTop: -3,
  },

  searchInput: {
    flex: 1,
    height: 54,
    fontSize: 16,
    color: TEXT,
  },


  carouselSection: {
    marginBottom: 22,
  },

  bannerCard: {
    marginRight: 0,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 5,
  },

  bannerImage: {
    width: "100%",
    height: "100%",
  },

  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    gap: 6,
  },

  paginationDot: {
    width: 7,
    height: 7,
    borderRadius: 10,
    backgroundColor: "#D8CFCB",
  },

  paginationDotActive: {
    width: 20,
    backgroundColor: PRIMARY,
  },

  restaurantSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal:
      HORIZONTAL_PADDING,
    marginBottom: 10,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: TEXT,
  },

  restaurantCount: {
    fontSize: 13,
    color: MUTED,
    fontWeight: "600",
  },

  listContent: {
    paddingHorizontal:
      HORIZONTAL_PADDING,
    paddingTop: 2,
    paddingBottom: 30,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 22,
    marginBottom: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 5,
  },

  cardPressed: {
    opacity: 0.9,
    transform: [
      {
        scale: 0.99,
      },
    ],
  },

  cardImage: {
    width: "100%",
    height: Math.min(
      Math.max(
        (SCREEN_WIDTH -
          HORIZONTAL_PADDING * 2) *
          0.5,
        170
      ),
      220
    ),
    backgroundColor: "#F7F2EF",
  },

  cardImagePlaceholder: {
    width: "100%",
    height: Math.min(
      Math.max(
        (SCREEN_WIDTH -
          HORIZONTAL_PADDING * 2) *
          0.5,
        170
      ),
      220
    ),
    backgroundColor: "#FFF1EA",
    alignItems: "center",
    justifyContent: "center",
  },

  placeholderIcon: {
    fontSize: 48,
  },

  cardBody: {
    padding: 17,
  },

  cardName: {
    fontSize: 21,
    fontWeight: "800",
    color: TEXT,
  },

  cardCuisine: {
    fontSize: 14,
    color: MUTED,
    marginTop: 5,
    marginBottom: 14,
  },

  cardMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF5F0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },

  star: {
    color: PRIMARY,
    fontSize: 16,
    marginRight: 5,
  },

  cardRating: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT,
  },

  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 100,
  },

  openBadgeActive: {
    backgroundColor: "#E8F7EC",
  },

  openBadgeClosed: {
    backgroundColor: "#FFEAEA",
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 50,
    marginRight: 6,
  },

  statusDotOpen: {
    backgroundColor: GREEN,
  },

  statusDotClosed: {
    backgroundColor: RED,
  },

  openBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },

  openText: {
    color: GREEN,
  },

  closedText: {
    color: RED,
  },


  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingTop: 80,
  },

  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFF0E9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  emptyIcon: {
    fontSize: 36,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 7,
  },

  emptyText: {
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
  },
});