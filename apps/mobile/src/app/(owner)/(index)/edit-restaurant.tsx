import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { openSettings } from "expo-linking";

import { api } from "@/lib/axios";
import { useUploadThing } from "@/lib/uploadthing";

export default function EditRestaurantScreen() {
  const queryClient = useQueryClient();

  const { data: restaurant, isLoading } = useQuery({
    queryKey: ["my-restaurant"],
    queryFn: () =>
      api.get("/restaurants/mine").then((res) => res.data),
  });

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [cuisineType, setCuisineType] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!restaurant) return;

    setName(restaurant.name);
    setDescription(restaurant.description ?? "");
    setAddress(restaurant.address);
    setCuisineType(restaurant.cuisineType);
    setImageUrl(restaurant.imageUrl ?? null);
  }, [restaurant]);

  const { startUpload, isUploading } = useUploadThing(
    "restaurantImage",
    {
      onClientUploadComplete: (res) => {
        setImageUrl(res[0].ufsUrl);
      },

      onUploadError: (error) => {
        Alert.alert("Upload Failed", error.message);
      },
    }
  );

  const { mutate: updateRestaurant, isPending } = useMutation({
    mutationFn: () =>
      api.patch(`/restaurants/${restaurant.id}`, {
        name,
        description,
        address,
        cuisineType,
        imageUrl,
      }),

    onSuccess: async () => {
      await queryClient.fetchQuery({
        queryKey: ["my-restaurant"],
        queryFn: () =>
          api
            .get("/restaurants/mine")
            .then((res) => res.data),
      });

      Alert.alert("Success", "Restaurant updated successfully");

      router.replace("/(owner)/(index)");
    },

    onError: (e: any) => {
      Alert.alert(
        "Error",
        e?.response?.data?.message ??
          "Something went wrong"
      );
    },
  });

  async function handlePickImage() {
    const { status } =
      await ImagePicker.getMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      const {
        status: newStatus,
      } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (newStatus !== "granted") {
        Alert.alert(
          "No Permissions",
          "Please allow gallery permission.",
          [
            { text: "Dismiss" },
            {
              text: "Open Settings",
              onPress: () => openSettings(),
            },
          ]
        );
        return;
      }
    }

    const result =
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes:
          ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

    if (
      result.canceled ||
      !result.assets?.length
    )
      return;

    const asset = result.assets[0];

    const pickedFile = new File(asset.uri);

    if (
      !pickedFile.exists ||
      !pickedFile.size
    ) {
      Alert.alert(
        "Upload Failed",
        "Unable to read selected image."
      );
      return;
    }

    const uploadFile = {
      uri: asset.uri,
      name:
        asset.fileName ??
        asset.uri.split("/").pop() ??
        `photo-${Date.now()}.jpg`,
      type:
        asset.mimeType ??
        "image/jpeg",
      size: pickedFile.size,
    };

    try {
      await startUpload([uploadFile as any]);
    } catch (err) {
      console.log(err);
    }
  }

  function handleSubmit() {
    if (
      !name ||
      !address ||
      !cuisineType
    ) {
      return Alert.alert(
        "All fields are mandatory"
      );
    }

    updateRestaurant();
  }

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator
          size="large"
          color={PRIMARY}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>
        Edit Restaurant
      </Text>

      <Text style={styles.subHeading}>
        Update your restaurant details.
      </Text>

      <Pressable
        style={styles.imageContainer}
        onPress={handlePickImage}
        disabled={isUploading}
      >
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <>
            <Text style={styles.uploadIcon}>
              📷
            </Text>

            <Text style={styles.uploadTitle}>
              {isUploading
                ? "Uploading..."
                : "Upload Restaurant Image"}
            </Text>

            <Text style={styles.uploadSubtitle}>
              Tap to choose from gallery
            </Text>
          </>
        )}
      </Pressable>

      <TextInput
        style={styles.input}
        placeholder="Restaurant Name"
        placeholderTextColor="#333"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={[
          styles.input,
          styles.multiline,
        ]}
        placeholder="Description"
        placeholderTextColor="#333"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <TextInput
        style={styles.input}
        placeholder="Restaurant Address"
        placeholderTextColor="#333"
        value={address}
        onChangeText={setAddress}
      />

      <TextInput
        style={styles.input}
        placeholder="Cuisine Type"
        placeholderTextColor="#333"
        value={cuisineType}
        onChangeText={setCuisineType}
      />

      <Pressable
        style={[
          styles.createButton,
          (isPending ||
            isUploading) &&
            styles.disabledButton,
        ]}
        onPress={handleSubmit}
        disabled={
          isPending ||
          isUploading
        }
      >
        {isPending ? (
          <ActivityIndicator
            color="#fff"
          />
        ) : (
          <Text
            style={
              styles.createButtonText
            }
          >
            Save Changes
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";

const styles = StyleSheet.create({
  loader: {
  flex: 1,
  justifyContent: "center",
  alignItems: "center",
},

  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
    paddingTop:30,
  },

  content: {
    padding: 24,
    paddingBottom: 40,
  },

  heading: {
    fontSize: 32,
    fontWeight: "800",
    color: "#222",
    textAlign: "center",
    marginTop: 10,
  },

  subHeading: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 30,
  },

  imageContainer: {
    height: 220,
    backgroundColor: "#fff",
    borderRadius: 22,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#FFD2C1",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 25,

    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 4,
  },

  image: {
    width: "100%",
    height: "100%",
    borderRadius: 20,
  },

  uploadIcon: {
    fontSize: 48,
    marginBottom: 10,
  },

  uploadTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: PRIMARY,
  },

  uploadSubtitle: {
    color: "#777",
    marginTop: 5,
    fontSize: 14,
  },

  input: {
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 16,
    marginBottom: 18,

    borderWidth: 1,
    borderColor: "#F2D9CF",

    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 3,
  },

  multiline: {
    height: 120,
    textAlignVertical: "top",
  },

  createButton: {
    backgroundColor: PRIMARY,
    borderRadius: 18,
    paddingVertical: 18,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,

    shadowColor: PRIMARY,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 8,
  },

  disabledButton: {
    backgroundColor: "#FFAE91",
  },

  createButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});