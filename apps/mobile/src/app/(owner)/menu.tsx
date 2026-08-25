import { useState } from 'react';
import { openSettings } from 'expo-linking';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { api } from '@/lib/axios';
import { useUploadThing } from '@/lib/uploadthing';
import { MenuCategory, MenuItem, Restaurant } from '@food-delivery/types';

export default function OwnerMenuScreen() {
  const queryClient = useQueryClient();
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemDescription, setNewItemDescription]=useState('');
  const [showEditCategory, setShowEditCategory] = useState(false);
const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
const [editCategoryName, setEditCategoryName] = useState('');
  const [showEditItem, setShowEditItem] = useState(false);
const [editingItemId, setEditingItemId] = useState<string | null>(null);
const [editItemName, setEditItemName] = useState('');
const [editItemDescription, setEditItemDescription] = useState('');
const [editItemPrice, setEditItemPrice] = useState('');
const [editItemImageUrl, setEditItemImageUrl] = useState<string | null>(null);

  const {
    data: restaurant,
    isPending: restaurantPending,
    isFetching: restaurantFetching,
  } = useQuery<Restaurant | null>({
    queryKey: ['my-restaurant'],
    queryFn: () =>
      api.get<Restaurant | null>('/restaurants/mine').then((r) => r.data),
  });

  const {
    data: categories = [],
    isPending: categoriesPending,
    isFetching: categoriesFetching,
  } = useQuery<MenuCategory[]>({
    queryKey: ['categories', restaurant?.id],
    queryFn: () =>
      api
        .get<MenuCategory[]>(`/menu/categories/${restaurant?.id}`)
        .then((r) => r.data),
    enabled: !!restaurant?.id,
  });

  const restaurantLoading = restaurantPending || restaurantFetching;
  const categoriesLoading =
    !!restaurant?.id && (categoriesPending || categoriesFetching);

  const { data: items = [] } = useQuery<MenuItem[]>({
    queryKey: ['menu-items', restaurant?.id],
    queryFn: () =>
      api.get<MenuItem[]>(`/menu/items/${restaurant?.id}`).then((r) => r.data),
    enabled: !!restaurant?.id,
  });

  const { mutate: addCategory, isPending: addingCategory } = useMutation({
    mutationFn: (name: string) => api.post('/menu/categories', { name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['categories', restaurant?.id],
      });
      setNewCategoryName('');
      setShowAddCategory(false);
    },
    onError: (e: { response?: { data?: { message?: string } } }) => {
      Alert.alert(
        'Error',
        e.response?.data?.message ?? 'Could not create category',
      );
    },
  });

  const { mutate: deleteCategory } = useMutation({
    mutationFn: (id: string) => api.delete(`/menu/categories/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['categories', restaurant?.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['menu-items', restaurant?.id],
      });
    },
    onError: (e: { response?: { data?: { message?: string } } }) => {
      Alert.alert(
        'Error',
        e.response?.data?.message ?? 'Could not delete category',
      );
    },
  });

  const {
  mutate: updateCategory,
  isPending:    updatingCategory,
} = useMutation({
  mutationFn: ({
    id,
    name,
  }: {
    id: string;
    name: string;
  }) =>
    api.patch(`/menu/categories/${id}`, {
      name,
    }),

  onSuccess: () => {
    void queryClient.invalidateQueries({
      queryKey: ['categories', restaurant?.id],
    });

    closeEditCategoryModal();
  },

  onError: (e: { response?: { data?: { message?: string } } }) => {
    Alert.alert(
      'Error',
      e.response?.data?.message ??
        'Could not update category',
    );
  },
});
const {
  mutate: updateItem,
  isPending: updatingItem,
} = useMutation({
  mutationFn: () =>
    api.patch(`/menu/items/${editingItemId}`, {
      name: editItemName.trim(),
      description: editItemDescription.trim(),
      price: editItemPrice.trim(),
      imageUrl: editItemImageUrl,
    }),

  onSuccess: () => {
    void queryClient.invalidateQueries({
      queryKey: ["menu-items", restaurant?.id],
    });

    closeEditItemModal();
  },

  onError: (e: any) => {
    console.log(
      "UPDATE ITEM ERROR:",
      JSON.stringify(e?.response?.data, null, 2)
    );

    const message = e?.response?.data?.message;

    const errorMessage = Array.isArray(message)
      ? message.join("\n")
      : typeof message === "string"
        ? message
        : "Could not update menu item";

    Alert.alert("Error", errorMessage);
  },
});

function closeEditItemModal() {
  setShowEditItem(false);

  setEditingItemId(null);
  setEditItemName('');
  setEditItemDescription('');
  setEditItemPrice('');
  setEditItemImageUrl(null);
}

function openEditItem(item: MenuItem) {
  setEditingItemId(item.id);

  setEditItemName(item.name);

  setEditItemDescription(
    item.description ?? ''
  );

  setEditItemPrice(
    String(item.price)
  );

  setEditItemImageUrl(
    item.imageUrl ?? null
  );

  setShowEditItem(true);
}

function closeEditCategoryModal() {
  setShowEditCategory(false);
  setEditingCategoryId(null);
  setEditCategoryName('');
}

  function openEditCategory(category: MenuCategory) {
  setEditingCategoryId(category.id);
  setEditCategoryName(category.name);
  setShowEditCategory(true);
}

  function handleAddCategory() {
    const name = newCategoryName.trim();
    if (!name) {
      Alert.alert('Name required', 'Please enter a category name.');
      return;
    }
    addCategory(name);
  }

function handleEditItem() {
  if (!editingItemId) {
    Alert.alert(
      'Error',
      'No item selected.'
    );
    return;
  }

  const name = editItemName.trim();
  const price = editItemPrice.trim();

  if (!name || !price) {
    Alert.alert(
      'Required fields',
      'Item name and price are required.'
    );
    return;
  }

  updateItem();
}

  function handleEditCategory() {
  const name = editCategoryName.trim();

  if (!name) {
    Alert.alert(
      'Name required',
      'Please enter a category name.',
    );
    return;
  }

  if (!editingCategoryId) {
    Alert.alert('Error', 'No category selected.');
    return;
  }

  updateCategory({
    id: editingCategoryId,
    name,
  });
}

  const [newItemImageUrl, setNewItemImageUrl] = useState<string | null>(null);

  const { startUpload, isUploading: uploadingItemImage } = useUploadThing(
    'menuItemImage',
    {
      onClientUploadComplete: (res) => {
        setNewItemImageUrl(res[0].ufsUrl);
      },
      onUploadError: (error) => {
        Alert.alert('Upload failed', error.message);
      },
    },
  );

  async function handlePickItemImage() {
    const { status } = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      const { status: newStatus } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (newStatus !== 'granted') {
        Alert.alert(
          'No Permissions',
          'You need to grant permission to your Photos',
          [
            { text: 'Dismiss' },
            {
              text: 'Open Settings',
              onPress: () => {
                void openSettings();
              },
            },
          ],
        );
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.length) return;

    const asset = result.assets[0];

    const pickedFile = new File(asset.uri);
    console.log('Picked item image real size:', pickedFile.exists ? pickedFile.size : 'unknown');

    if (!pickedFile.exists || !pickedFile.size) {
      Alert.alert('Upload Failed', 'Could not read the selected file.');
      return;
    }

    const fileName = asset.fileName ?? asset.uri.split('/').pop() ?? `item-${Date.now()}.jpg`;
    const fileType = asset.mimeType ?? 'image/jpeg';

    const uploadFile = {
      uri: asset.uri,
      name: fileName,
      type: fileType,
      size: pickedFile.size,
    };

    try {
      await startUpload([uploadFile as any]);
    } catch (e) {
      console.log('startUpload threw:', e);
    }
  }

  const { mutate: addItem, isPending: addingItem } = useMutation({
    mutationFn: () =>
      api.post('/menu/items', {
        categoryId: selectedCategoryId,
        name: newItemName,
        description: newItemDescription,
        price: newItemPrice,
        imageUrl: newItemImageUrl,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['menu-items', restaurant?.id],
      });
      setNewItemName('');
      setNewItemPrice('');
      setNewItemDescription('');
      setNewItemImageUrl(null);
      setShowAddItem(false);
    },
    onError: (e: { response?: { data?: { message?: string } } }) => {
      Alert.alert(
        'Error',
        e.response?.data?.message ?? 'Could not create menu item',
      );
    },
  });

  const { mutate: toggleAvailability } = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      api.patch(`/menu/items/${id}`, { isAvailable }),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['menu-items', restaurant?.id],
      }),
    onError: (e: { response?: { data?: { message?: string } } }) => {
      Alert.alert(
        'Error',
        e.response?.data?.message ?? 'Could not update availability',
      );
    },
  });

  function handleAddItem() {
    const name = newItemName.trim();
    const price = newItemPrice.trim();
    if (!name || !price) {
      Alert.alert('Required fields', 'Item name and price are required.');
      return;
    }
    if (!selectedCategoryId) {
      Alert.alert('Error', 'No category selected.');
      return;
    }
    addItem();
  }

  function closeAddItemModal() {
    setShowAddItem(false);
    setNewItemName('');
    setNewItemPrice('');
    setNewItemDescription('');
    setNewItemImageUrl(null);
  }

  const { mutate: deleteItem } = useMutation({
    mutationFn: (id: string) => api.delete(`/menu/items/${id}`),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['menu-items', restaurant?.id],
      }),
  });

  if (restaurantLoading || categoriesLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#FF6B35" />
        </View>
      </SafeAreaView>
    );
  }

  if (!restaurant) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.centered}>
          <Text style={styles.emptyText}>
            Create your restaurant on the Orders tab first.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Pressable
        style={styles.addButton}
        onPress={() => setShowAddCategory(true)}
      >
        <Text style={styles.addButtonText}>+ Add Category</Text>
      </Pressable>

      <FlatList
        style={styles.list}
        data={categories}
        keyExtractor={(item) => item.id}
        renderItem={({ item: category }) => {
          const categoryItems = items.filter(
            (i) => i.categoryId === category.id,
          );
          return (
            <View style={styles.categoryBlock}>
              <View style={styles.categoryHeader}>
                <Text style={styles.categoryName}>{category.name}</Text>
                <Pressable
                  onPress={() => {
                    Alert.alert(
                      'Delete category?',
                      'All items in this category will also be deleted.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: () => {
                            deleteCategory(category.id);
                          },
                        },
                      ],
                    );
                  }}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
                 <Pressable
      onPress={() => openEditCategory(category)}
    >
      <Text style={styles.editText}>Edit</Text>
    </Pressable>
              </View>

              {categoryItems.map((item) => {
                const isAvailable = item.isAvailable !== false;
                return (
                  <View key={item.id} style={styles.itemRow}>
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.itemThumb}
                      />
                    ) : null}
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemPrice}>₹{item.price}</Text>
                    </View>
                    <View style={styles.itemActions}>
                      <View style={styles.availabilityRow}>
                        <Text style={styles.availabilityLabel}>
                          {isAvailable ? 'Available' : 'Unavailable'}
                        </Text>
                        <Switch
                          value={isAvailable}
                          onValueChange={(value) =>
                            toggleAvailability({
                              id: item.id,
                              isAvailable: value,
                            })
                          }
                          trackColor={{ false: '#FECACA', true: '#86EFAC' }}
                          thumbColor={isAvailable ? '#22C55E' : '#EF4444'}
                        />
                      </View>
            <View style={styles.categoryActions}>
                          <Pressable
                        onPress={() => {
                          Alert.alert('Delete item?', item.name, [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: () => deleteItem(item.id),
                            },
                          ]);
                        }}
                      >
                        <Text style={styles.deleteText}>Delete</Text>
                      </Pressable>
                      <Pressable
  onPress={() => openEditItem(item)}
>
  <Text style={styles.editText}>
    Edit
  </Text>
</Pressable>
            </View>
                    </View>
                  </View>
                );
              })}

              <Pressable
                style={styles.addItemButton}
                onPress={() => {
                  setSelectedCategoryId(category.id);
                  setShowAddItem(true);
                }}
              >
                <Text style={styles.addItemText}>+ Add Item</Text>
              </Pressable>
            </View>
          );
        }}
      />

      <Modal visible={showAddCategory} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>New Category</Text>
            <TextInput
              style={styles.input}
              placeholder="Category name"
              value={newCategoryName}
              onChangeText={setNewCategoryName}
            />
            <Pressable
              style={styles.button}
              onPress={handleAddCategory}
              disabled={addingCategory || !newCategoryName.trim()}
            >
              {addingCategory ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Create</Text>
              )}
            </Pressable>
            <Pressable onPress={() => setShowAddCategory(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
  visible={showEditCategory}
  transparent
  animationType="slide"
>
  <View style={styles.modalOverlay}>
    <View style={styles.modal}>
      <Text style={styles.modalTitle}>
        Edit Category
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Category name"
        placeholderTextColor="#777"
        value={editCategoryName}
        onChangeText={setEditCategoryName}
      />

      <Pressable
        style={styles.button}
        onPress={handleEditCategory}
        disabled={
          updatingCategory ||
          !editCategoryName.trim()
        }
      >
        {updatingCategory ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            Save Changes
          </Text>
        )}
      </Pressable>

      <Pressable
        onPress={closeEditCategoryModal}
      >
        <Text style={styles.cancelText}>
          Cancel
        </Text>
      </Pressable>
    </View>
  </View>
</Modal>

      <Modal visible={showAddItem} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>New Item</Text>

            <Pressable
              style={styles.imagePicker}
              onPress={() => void handlePickItemImage()}
              disabled={uploadingItemImage}
            >
              {newItemImageUrl ? (
                <Image
                  source={{ uri: newItemImageUrl }}
                  style={styles.itemImage}
                />
              ) : (
                <Text style={styles.imagePickerText}>
                  {uploadingItemImage
                    ? 'Uploading...'
                    : 'Tap to add item image'}
                </Text>
              )}
            </Pressable>

            <TextInput
              style={styles.input}
              placeholder="Item name"
              value={newItemName}
              onChangeText={setNewItemName}
            />
            <TextInput
  style={[styles.input, styles.descriptionInput]}
  placeholder="Item description"
  placeholderTextColor="#777"
  value={newItemDescription}
  onChangeText={setNewItemDescription}
  multiline
  textAlignVertical="top"
/>
            <TextInput
              style={styles.input}
              placeholder="Price e.g. 8.99"
              value={newItemPrice}
              onChangeText={setNewItemPrice}
              keyboardType="decimal-pad"
            />
            <Pressable
              style={styles.button}
              onPress={handleAddItem}
              disabled={
                addingItem ||
                uploadingItemImage ||
                !newItemName.trim() ||
                !newItemPrice.trim()
              }
            >
              {addingItem ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Create</Text>
              )}
            </Pressable>
            <Pressable onPress={closeAddItemModal}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
  visible={showEditItem}
  transparent
  animationType="slide"
>
  <View style={styles.modalOverlay}>
    <View style={styles.modal}>

      <Text style={styles.modalTitle}>
        Edit Item
      </Text>

      <Pressable
        style={styles.imagePicker}
        onPress={() =>
          void handlePickItemImage()
        }
        disabled={uploadingItemImage}
      >
        {editItemImageUrl ? (
          <Image
            source={{
              uri: editItemImageUrl,
            }}
            style={styles.itemImage}
          />
        ) : (
          <Text style={styles.imagePickerText}>
            {uploadingItemImage
              ? 'Uploading...'
              : 'Tap to add item image'}
          </Text>
        )}
      </Pressable>

      <TextInput
        style={styles.input}
        placeholder="Item name"
        placeholderTextColor="#777"
        value={editItemName}
        onChangeText={setEditItemName}
      />

      <TextInput
        style={[
          styles.input,
          styles.descriptionInput,
        ]}
        placeholder="Item description"
        placeholderTextColor="#777"
        value={editItemDescription}
        onChangeText={setEditItemDescription}
        multiline
        textAlignVertical="top"
      />

      <TextInput
        style={styles.input}
        placeholder="Price e.g. 8.99"
        placeholderTextColor="#777"
        value={editItemPrice}
        onChangeText={setEditItemPrice}
        keyboardType="decimal-pad"
      />

      <Pressable
        style={styles.button}
        onPress={handleEditItem}
        disabled={
          updatingItem ||
          uploadingItemImage ||
          !editItemName.trim() ||
          !editItemPrice.trim()
        }
      >
        {updatingItem ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            Save Changes
          </Text>
        )}
      </Pressable>

      <Pressable
        onPress={closeEditItemModal}
      >
        <Text style={styles.cancelText}>
          Cancel
        </Text>
      </Pressable>

    </View>
  </View>
</Modal>
    </SafeAreaView>
  );
}
const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const TEXT = "#222";
const MUTED = "#777";
const BORDER = "#F2D9CF";
const DANGER = "#EF4444";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  list: {
    flex: 1,
  },

  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },

  emptyText: {
    fontSize: 16,
    color: MUTED,
    textAlign: "center",
    lineHeight: 24,
  },

  /* =========================
     ADD CATEGORY BUTTON
  ========================= */

  addButton: {
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 18,
    paddingVertical: 16,
    backgroundColor: PRIMARY,
    borderRadius: 18,
    alignItems: "center",

    shadowColor: PRIMARY,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 7,
  },

  addButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
    letterSpacing: 0.3,
  },

  /* =========================
     CATEGORY
  ========================= */

  categoryBlock: {
    marginHorizontal: 20,
    marginBottom: 22,
    padding: 18,
    backgroundColor: "#fff",
    borderRadius: 22,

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

  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    paddingBottom: 12,

    borderBottomWidth: 1,
    borderBottomColor: "#F5E5DE",
  },

  categoryName: {
    fontSize: 20,
    fontWeight: "800",
    color: TEXT,
    flex: 1,
  },

  deleteText: {
    color: DANGER,
    fontSize: 14,
    fontWeight: "600",
  },

  /* =========================
     MENU ITEM
  ========================= */

  itemRow: {
    flexDirection: "row",
    alignItems: "center",

    paddingVertical: 12,
    paddingHorizontal: 4,

    borderBottomWidth: 1,
    borderBottomColor: "#F6EAE5",

    gap: 12,
  },

  itemThumb: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: "#F8F8F8",
  },

  itemInfo: {
    flex: 1,
    minWidth: 0,
  },

  itemName: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT,
  },

  itemPrice: {
    fontSize: 15,
    color: PRIMARY,
    fontWeight: "700",
    marginTop: 5,
  },

  itemActions: {
    alignItems: "flex-end",
    gap: 6,
    flexShrink: 0,
  },

  availabilityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },

  availabilityLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: MUTED,
    width: 76,
    textAlign: "right",
  },

  /* =========================
     ADD ITEM BUTTON
  ========================= */

  addItemButton: {
    marginTop: 14,
    paddingVertical: 13,
    borderRadius: 14,

    borderWidth: 1.5,
    borderColor: PRIMARY,
    borderStyle: "dashed",

    alignItems: "center",
    backgroundColor: "#FFF9F6",
  },

  addItemText: {
    color: PRIMARY,
    fontSize: 15,
    fontWeight: "700",
  },

  /* =========================
     MODAL
  ========================= */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(34, 34, 34, 0.55)",
    justifyContent: "flex-end",
  },
descriptionInput: {
  height: 100,
  paddingTop: 15,
},
  modal: {
    backgroundColor: BACKGROUND,

    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,

    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 32,

    gap: 14,

    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: {
      width: 0,
      height: -5,
    },
    elevation: 12,
  },

  modalTitle: {
    fontSize: 25,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 6,
  },

  /* =========================
     INPUT
  ========================= */

  input: {
    backgroundColor: "#fff",

    borderWidth: 1,
    borderColor: BORDER,

    borderRadius: 16,

    paddingHorizontal: 18,
    paddingVertical: 15,

    fontSize: 16,
    color: TEXT,

    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 2,
  },

  /* =========================
     MODAL BUTTON
  ========================= */

  button: {
    backgroundColor: PRIMARY,
    borderRadius: 17,
    paddingVertical: 17,
    alignItems: "center",

    shadowColor: PRIMARY,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 7,
  },

  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.3,
  },

  cancelText: {
    textAlign: "center",
    color: MUTED,
    fontSize: 15,
    fontWeight: "600",
    paddingVertical: 6,
  },

  /* =========================
     IMAGE PICKER
  ========================= */

  imagePicker: {
    height: 150,

    backgroundColor: "#fff",

    borderRadius: 18,

    borderWidth: 2,
    borderColor: "#FFD2C1",
    borderStyle: "dashed",

    alignItems: "center",
    justifyContent: "center",

    overflow: "hidden",

    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 2,
  },

  itemImage: {
    width: "100%",
    height: "100%",
  },

  imagePickerText: {
    color: PRIMARY,
    fontSize: 15,
    fontWeight: "600",
  },
  categoryActions: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 16,
},

editText: {
  color: PRIMARY,
  fontSize: 14,
  fontWeight: '700',
  marginLeft:20,
},
});