import { StyleSheet, Text, View, Button } from "react-native";
import { useAuth } from "@/context/auth-context";

export default function CustomerProfileScreen() {
  
const {user,logout} = useAuth();
console.log(user);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Profile</Text>
      <Text style={styles.text}>{user?.firstName} {user?.lastName}</Text>
      <Text style={styles.text}>{user?.role}</Text>

      <Button title="Logout" onPress={() => {void logout()}} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 20,
  },
});