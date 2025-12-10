import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { loginWithEmail } from "src/services/Backend/Firebase/auth";

const LoginScreen = () => {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false); // Loading state

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Warning", "Please enter your email and password.");
      return;
    }

    setLoading(true); // Start loading

    try {
      const user = await loginWithEmail(email, password);

      if (!user.emailVerified) {
        Alert.alert(
          "Email Verification Required",
          "Please verify your email address before logging in. Check your inbox for a verification email."
        );
        return;
      }

      // Navigate to HomeScreen if login successful
      navigation.navigate("HomeScreen");
    } catch (error: any) {
      Alert.alert("Login Error", error.message);
    } finally {
      setLoading(false); // Stop loading
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Matching App</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#999"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#999"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("Register")}>
        <Text style={styles.linkText}>
          Don't have an account? <Text style={styles.boldText}>Register</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  title: {
    fontSize: 36,
    fontWeight: "800",
    color: "#FF6F00",
    marginBottom: 48,
    letterSpacing: 0.5,
  },
  input: {
    width: "100%",
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#FFE0B2",
    marginBottom: 20,
    backgroundColor: "#FFF",
    fontSize: 16,
    color: "#333",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  button: {
    backgroundColor: "#FF6F00",
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 16,
    width: "100%",
    alignItems: "center",
    marginTop: 16,
    shadowColor: "#FF6F00",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  linkText: {
    marginTop: 32,
    color: "#666",
    fontSize: 16,
    letterSpacing: 0.3,
  },
  boldText: {
    color: "#FF6F00",
    fontWeight: "700",
  },
});

export default LoginScreen;
