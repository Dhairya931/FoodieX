import { useState } from "react";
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
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { router } from "expo-router";

import { useAuth } from "@/context/auth-context";
import { UserRole } from "@food-delivery/types";

export default function RegisterScreen() {
  const { register } = useAuth();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.CUSTOMER);
  const [isLoading, setIsLoading] = useState(false);

  async function handleRegister() {
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password.trim()
    ) {
      return Alert.alert("Error", "Please fill all fields.");
    }

    if (password.length < 6) {
      return Alert.alert(
        "Invalid Password",
        "Password must contain at least 6 characters."
      );
    }

    if (phone.length !== 10) {
      return Alert.alert(
        "Invalid Phone Number",
        "Please enter a valid 10-digit phone number."
      );
    }

    setIsLoading(true);

    try {
      await register({
        firstName,
        lastName,
        email,
        password,
        phonenumber: `+91${phone}`,
        role,
      });

      Alert.alert("Success", "Registration Successful!");

      router.replace("/login");
    } catch {
      Alert.alert("Registration Failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
      <KeyboardAvoidingView
    style={{ flex: 1 }}
    behavior={Platform.OS === "ios" ? "padding" : undefined}
  >
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>Create Account</Text>
      <Text style={styles.subHeading}>Join FoodieX Today</Text>

      <View style={styles.logoContainer}>
        <Image
          source={require("../../assets/images/icon2.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <TextInput
        style={styles.input}
        placeholder="First Name"
        value={firstName}
        onChangeText={setFirstName}
      />

      <TextInput
        style={styles.input}
        placeholder="Last Name"
        value={lastName}
        onChangeText={setLastName}
      />

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <View style={styles.phoneContainer}>
        <View style={styles.countryCode}>
          <Text style={styles.countryText}>+91</Text>
        </View>

        <TextInput
          style={styles.phoneInput}
          placeholder="Phone Number"
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={(text) =>
            setPhone(text.replace(/[^0-9]/g, ""))
          }
        />
      </View>

      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={role}
          onValueChange={(value) => setRole(value as UserRole)}
        >
          <Picker.Item
            label="Customer"
            value={UserRole.CUSTOMER}
          />

          <Picker.Item
            label="Restaurant Owner"
            value={UserRole.RESTAURANT_OWNER}
          />

          <Picker.Item
            label="Driver"
            value={UserRole.DRIVER}
          />
        </Picker>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable
        style={[
          styles.registerButton,
          isLoading && styles.buttonDisabled,
        ]}
        onPress={handleRegister}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.registerButtonText}>
            REGISTER
          </Text>
        )}
      </Pressable>

      <Pressable onPress={() => router.back()}>
        <Text style={styles.loginText}>
          Already have an account?
          <Text style={styles.loginHighlight}> Login</Text>
        </Text>
      </Pressable>
      </ScrollView>
      </KeyboardAvoidingView>
  );
}

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
    justifyContent: "center",
    paddingHorizontal: 28,
  },

  heading: {
    fontSize: 34,
    fontWeight: "800",
    color: "#222",
    textAlign: "center",
  },

  subHeading: {
    fontSize: 17,
    color: "#666",
    textAlign: "center",
    marginTop: 6,
    fontWeight:"800",
    marginBottom: 24,
  },

  logoContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#fff",
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 25,

    shadowColor: PRIMARY,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 12,
  },

  logo: {
     width: 150,
  height: 150,
  borderRadius: 70,
  },

  input: {
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F2D9CF",

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
  },

  phoneContainer: {
    flexDirection: "row",
    marginBottom: 16,
  },

  countryCode: {
    width: 70,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
    borderWidth: 1,
    borderColor: "#F2D9CF",
  },

  countryText: {
    fontWeight: "700",
    fontSize: 16,
    color: "#222",
  },

  phoneInput: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: "#F2D9CF",
    paddingHorizontal: 18,
    fontSize: 16,
  },

  pickerContainer: {
    backgroundColor: "#fff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F2D9CF",
    marginBottom: 16,
    overflow: "hidden",
  },

  registerButton: {
    backgroundColor: PRIMARY,
    paddingVertical: 17,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,

    shadowColor: PRIMARY,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 10,
  },

  buttonDisabled: {
    backgroundColor: "#FFAE91",
  },

  registerButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 1,
  },

  loginText: {
    marginTop: 25,
    textAlign: "center",
    fontSize: 15,
    color: "#666",
  },

  loginHighlight: {
    color: PRIMARY,
    fontWeight: "700",
  },
});