import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "@/context/auth-context";
import { router } from "expo-router";

export default function LoginScreen() {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      return Alert.alert("Error", "All fields are mandatory");
    }

    setIsLoading(true);

    try {
      await login(email, password);
    } catch {
      Alert.alert("Login Failed", "Invalid email or password");
      setEmail("");
      setPassword("");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Welcome Back to FoodieX</Text>

      <View style={styles.logoContainer}>
              <Image
                source={require("../../assets/images/icon2.png")}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Email Address"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#999"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Pressable
          style={({ pressed }) => [
            styles.loginButton,
            pressed && styles.buttonPressed,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={handleLogin}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.loginText}>LOGIN</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.registerContainer}
          onPress={() => router.push("/register")}
        >
          <Text style={styles.registerText}>
            Don't have an account?
            <Text style={styles.registerHighlight}> Register Now</Text>
          </Text>
        </Pressable>
      </View>
    </View>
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
    fontSize: 30,
    fontWeight: "800",
    color: "#222",
    textAlign: "center",
    marginBottom:20 ,
  },

  subHeading: {
    fontSize: 17,
    color: "#666",
    textAlign: "center",
    marginBottom: 28,
  },

  logoContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#fff",
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 40,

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
    borderRadius:75,
  },

  form: {
    width: "100%",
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
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 3,
  },

  loginButton: {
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

  buttonPressed: {
    opacity: 0.85,
  },

  buttonDisabled: {
    backgroundColor: "#FFAE91",
  },

  loginText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 1,
  },

  registerContainer: {
    marginTop: 30,
    alignItems: "center",
  },

  registerText: {
    fontSize: 15,
    color: "#666",
  },

  registerHighlight: {
    color: PRIMARY,
    fontWeight: "700",
  },
});