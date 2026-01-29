import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function PriceGuessScreen() {
  const [price, setPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [existingGuess, setExistingGuess] = useState(null);

  const navigation = useNavigation();
  const { session, participant } = useSession();

  const whiskey = session?.activeWhiskey;

  useEffect(() => {
    if (whiskey && participant) {
      loadExistingGuess();
    }
  }, [whiskey, participant]);

  useEffect(() => {
    if (session?.activeWhiskey?.state !== "price_guess_open") {
      navigation.replace("Waiting");
    }
  }, [session?.activeWhiskey?.state]);

  const loadExistingGuess = async () => {
    try {
      const data = await api.getPriceGuess(participant.id, whiskey.id);
      if (data.priceGuess) {
        setExistingGuess(data.priceGuess);
        setPrice(data.priceGuess.guessed_price_zar.toString());
      }
    } catch (error) {
      console.error("Error loading price guess:", error);
    }
  };

  const handleSubmit = async () => {
    if (!whiskey || !participant) return;

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert("Error", "Please enter a valid price");
      return;
    }

    setSubmitting(true);
    try {
      await api.submitPriceGuess({
        participantId: participant.id,
        whiskeyId: whiskey.id,
        guessedPriceZAR: priceNum,
      });

      Alert.alert("Success", "Price guess submitted!", [
        { text: "OK", onPress: () => navigation.replace("Waiting") },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to submit price guess");
    } finally {
      setSubmitting(false);
    }
  };

  if (!whiskey) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>No active whiskey</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.content}>
        <Text style={styles.title}>{whiskey.name}</Text>
        <Text style={styles.distillery}>{whiskey.distillery}</Text>

        <Text style={styles.instruction}>
          How much do you think this whiskey costs?
        </Text>

        <View style={styles.inputContainer}>
          <Text style={styles.currency}>ZAR</Text>
          <TextInput
            style={styles.input}
            value={price}
            onChangeText={setPrice}
            placeholder="0.00"
            placeholderTextColor="#666"
            keyboardType="decimal-pad"
            autoFocus
          />
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Guess</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    justifyContent: "center",
  },
  title: {
    ...typography.h2,
    textAlign: "center",
    marginBottom: 8,
  },
  distillery: {
    ...typography.bodyLarge,
    color: colors.accent,
    textAlign: "center",
    marginBottom: 60,
  },
  instruction: {
    ...typography.bodyLarge,
    textAlign: "center",
    marginBottom: 40,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  currency: {
    fontSize: 24,
    color: colors.accent,
    marginRight: 12,
    fontWeight: "600",
  },
  input: {
    flex: 1,
    fontSize: 48,
    color: colors.textDark,
    fontWeight: "bold",
  },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 18,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  submitButtonText: {
    ...typography.button,
  },
  text: {
    ...typography.body,
  },
});
