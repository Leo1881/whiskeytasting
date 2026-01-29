import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function WaitingScreen() {
  const navigation = useNavigation();
  const { session, participant, refreshSession } = useSession();
  const [checkingSubmission, setCheckingSubmission] = useState(false);

  useEffect(() => {
    const checkAndNavigate = async () => {
      if (!session?.activeWhiskey || !participant) return;

      // Add a small delay to ensure any recent submissions are saved
      await new Promise((resolve) => setTimeout(resolve, 500));

      const whiskey = session.activeWhiskey;

      // If whiskey is revealed or completed, go to summary
      if (whiskey.state === "revealed" || whiskey.state === "completed") {
        navigation.replace("Summary");
        return;
      }

      // If whiskey is in rating phase, check if user has already submitted
      if (
        whiskey.state === "rating_open" ||
        whiskey.state === "price_guess_open"
      ) {
        setCheckingSubmission(true);
        try {
          // Refresh session first to get latest data
          await refreshSession();

          // Wait a bit more for the refresh
          await new Promise((resolve) => setTimeout(resolve, 300));

          // Check if user has already submitted a rating
          const ratingData = await api.getRating(participant.id, whiskey.id);
          const hasRating =
            ratingData.rating && ratingData.rating.nose_score !== null;

          // If user hasn't submitted yet, go to rating screen
          if (!hasRating) {
            navigation.replace("RatingAndPrice");
          }
          // If user has already submitted, stay on waiting screen
        } catch (error) {
          // If error (e.g., no rating found), check again after a delay
          setTimeout(async () => {
            try {
              const ratingData = await api.getRating(
                participant.id,
                whiskey.id,
              );
              const hasRating =
                ratingData.rating && ratingData.rating.nose_score !== null;
              if (!hasRating) {
                navigation.replace("RatingAndPrice");
              }
            } catch (e) {
              // If still error, allow navigation
              navigation.replace("RatingAndPrice");
            }
          }, 1000);
        } finally {
          setCheckingSubmission(false);
        }
      }
    };

    checkAndNavigate();
  }, [session?.activeWhiskey, participant]);

  // Only show current whiskey if it's actually started (not pending)
  const activeWhiskey =
    session?.activeWhiskey && session.activeWhiskey.state !== "pending"
      ? session.activeWhiskey
      : null;

  // Determine waiting message based on whiskey state
  const getWaitingMessage = () => {
    if (!activeWhiskey) {
      return "Waiting for admin to start";
    }

    if (
      activeWhiskey.state === "rating_open" ||
      activeWhiskey.state === "price_guess_open"
    ) {
      return "Waiting for admin to complete submissions";
    }

    return "Waiting for admin to start";
  };

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={styles.text}>{getWaitingMessage()}</Text>
      {activeWhiskey && (
        <Text style={styles.subtext}>Current: {activeWhiskey.name}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  text: {
    ...typography.bodyLarge,
    marginTop: 20,
    textAlign: "center",
  },
  subtext: {
    ...typography.bodySmall,
    marginTop: 10,
    textAlign: "center",
  },
});
