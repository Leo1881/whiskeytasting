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
  ScrollView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function RatingAndPriceScreen() {
  const [noseScore, setNoseScore] = useState(3);
  const [palateScore, setPalateScore] = useState(3);
  const [finishScore, setFinishScore] = useState(3);
  const [price, setPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [existingRating, setExistingRating] = useState(null);
  const [existingGuess, setExistingGuess] = useState(null);

  const navigation = useNavigation();
  const { session, participant, refreshSession } = useSession();

  const whiskey = session?.activeWhiskey;

  useEffect(() => {
    if (whiskey && participant) {
      loadExistingData();
    }
  }, [whiskey, participant]);

  useEffect(() => {
    // Check if user has already submitted and redirect immediately if so
    const checkSubmission = async () => {
      if (!whiskey || !participant) return;

      try {
        const ratingData = await api.getRating(participant.id, whiskey.id);
        const hasRating =
          ratingData.rating && ratingData.rating.nose_score !== null;

        // If user has already submitted, redirect to waiting screen immediately
        if (hasRating) {
          navigation.replace("Waiting");
          return;
        }
      } catch (error) {
        // If error checking rating (e.g., 404), user hasn't submitted yet, continue
      }

      // Navigate away if whiskey state is not rating_open or price_guess_open
      if (
        session?.activeWhiskey?.state !== "rating_open" &&
        session?.activeWhiskey?.state !== "price_guess_open"
      ) {
        if (
          session?.activeWhiskey?.state === "revealed" ||
          session?.activeWhiskey?.state === "completed"
        ) {
          navigation.replace("Summary");
        } else {
          navigation.replace("Waiting");
        }
      }
    };

    checkSubmission();
  }, [session?.activeWhiskey?.state, whiskey, participant]);

  const loadExistingData = async () => {
    try {
      // Load existing rating
      const ratingData = await api.getRating(participant.id, whiskey.id);
      if (ratingData.rating && ratingData.rating.nose_score !== null) {
        // User has already submitted - redirect to waiting screen
        navigation.replace("Waiting");
        return;
      }

      if (ratingData.rating) {
        setExistingRating(ratingData.rating);
        setNoseScore(ratingData.rating.nose_score || 3);
        setPalateScore(ratingData.rating.palate_score || 3);
        setFinishScore(ratingData.rating.finish_score || 3);
      }

      // Load existing price guess
      const guessData = await api.getPriceGuess(participant.id, whiskey.id);
      if (guessData.priceGuess) {
        setExistingGuess(guessData.priceGuess);
        setPrice(guessData.priceGuess.guessed_price_zar.toString());
      }
    } catch (error) {
      // If error (e.g., 404), user hasn't submitted yet, continue normally
      console.error("Error loading existing data:", error);
    }
  };

  const handleSubmit = async () => {
    if (!whiskey || !participant) return;

    // Validate price if entered (optional during rating_open, but validate if provided)
    if (price && price.trim() !== "") {
      const priceNum = parseFloat(price);
      if (isNaN(priceNum) || priceNum <= 0) {
        Alert.alert("Error", "Please enter a valid price");
        return;
      }
    }

    setSubmitting(true);
    try {
      // Submit rating if we're in rating phase or haven't submitted yet
      if (whiskey.state === "rating_open" || !existingRating) {
        await api.submitRating({
          participantId: participant.id,
          whiskeyId: whiskey.id,
          noseScore: noseScore,
          palateScore: palateScore,
          finishScore: finishScore,
        });
      }

      // Submit price guess if price is entered (can submit during rating_open phase too)
      if (price && price.trim() !== "") {
        const priceNum = parseFloat(price);
        if (!isNaN(priceNum) && priceNum > 0) {
          // Only submit if it's different from existing guess
          if (
            !existingGuess ||
            priceNum !== parseFloat(existingGuess.guessed_price_zar)
          ) {
            await api.submitPriceGuess({
              participantId: participant.id,
              whiskeyId: whiskey.id,
              guessedPriceZAR: priceNum,
            });
          }
        }
      }

      // Wait a moment for the submission to be saved
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Refresh session to get latest state
      if (session?.id) {
        await refreshSession();
        // Wait a bit more for refresh to complete
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // Get updated session data directly from API
      let updatedSession = session;
      if (session?.id) {
        try {
          const updatedSessionData = await api.getSession(session.id);
          updatedSession = updatedSessionData.session;
        } catch (error) {
          console.error("Error fetching updated session:", error);
        }
      }

      // Check if there are more whiskeys (excluding current one)
      const allWhiskeys = updatedSession?.whiskeys || [];
      const remainingWhiskeys = allWhiskeys.filter(
        (w) => w.id !== whiskey.id && w.state !== "completed",
      );

      // Navigate based on remaining whiskeys
      if (remainingWhiskeys.length === 0 && allWhiskeys.length > 0) {
        navigation.replace("ThankYou");
      } else {
        navigation.replace("Waiting");
      }
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to submit");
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

  const canSubmitRating = whiskey.state === "rating_open" || !existingRating;
  const canSubmitPrice =
    whiskey.state === "price_guess_open" ||
    whiskey.state === "revealed" ||
    !existingGuess;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>{whiskey.name}</Text>
        <Text style={styles.distillery}>{whiskey.distillery}</Text>
        {whiskey.region && <Text style={styles.region}>{whiskey.region}</Text>}

        {/* Rating Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rating</Text>

          <View style={styles.ratingSection}>
            <Text style={styles.label}>Nose</Text>
            <View style={styles.buttonRow}>
              {[1, 2, 3, 4, 5].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={[
                    styles.ratingButton,
                    noseScore === num && styles.ratingButtonSelected,
                    !canSubmitRating && styles.ratingButtonDisabled,
                  ]}
                  onPress={() => canSubmitRating && setNoseScore(num)}
                  disabled={!canSubmitRating}
                >
                  <Text
                    style={[
                      styles.ratingButtonText,
                      noseScore === num && styles.ratingButtonTextSelected,
                    ]}
                  >
                    {num}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.ratingSection}>
            <Text style={styles.label}>Palate</Text>
            <View style={styles.buttonRow}>
              {[1, 2, 3, 4, 5].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={[
                    styles.ratingButton,
                    palateScore === num && styles.ratingButtonSelected,
                    !canSubmitRating && styles.ratingButtonDisabled,
                  ]}
                  onPress={() => canSubmitRating && setPalateScore(num)}
                  disabled={!canSubmitRating}
                >
                  <Text
                    style={[
                      styles.ratingButtonText,
                      palateScore === num && styles.ratingButtonTextSelected,
                    ]}
                  >
                    {num}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.ratingSection}>
            <Text style={styles.label}>Finish</Text>
            <View style={styles.buttonRow}>
              {[1, 2, 3, 4, 5].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={[
                    styles.ratingButton,
                    finishScore === num && styles.ratingButtonSelected,
                    !canSubmitRating && styles.ratingButtonDisabled,
                  ]}
                  onPress={() => canSubmitRating && setFinishScore(num)}
                  disabled={!canSubmitRating}
                >
                  <Text
                    style={[
                      styles.ratingButtonText,
                      finishScore === num && styles.ratingButtonTextSelected,
                    ]}
                  >
                    {num}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Price Guess Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Price Guess</Text>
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
              editable={canSubmitPrice}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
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
    marginBottom: 4,
  },
  region: {
    ...typography.bodySmall,
    textAlign: "center",
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: 20,
    textAlign: "center",
  },
  ratingSection: {
    marginBottom: 25,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    ...typography.h3,
    marginBottom: 12,
    color: colors.textDark,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  ratingButton: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.border,
  },
  ratingButtonSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  ratingButtonDisabled: {
    opacity: 0.5,
  },
  ratingButtonText: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  ratingButtonTextSelected: {
    color: "#ffffff",
  },
  instruction: {
    ...typography.bodyLarge,
    textAlign: "center",
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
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
    marginTop: 20,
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
