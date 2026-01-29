import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import Slider from "../components/Slider";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function RatingScreen() {
  const [noseScore, setNoseScore] = useState(5);
  const [palateScore, setPalateScore] = useState(5);
  const [finishScore, setFinishScore] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [existingRating, setExistingRating] = useState(null);

  const navigation = useNavigation();
  const { session, participant } = useSession();

  const whiskey = session?.activeWhiskey;

  useEffect(() => {
    if (whiskey && participant) {
      loadExistingRating();
    }
  }, [whiskey, participant]);

  useEffect(() => {
    if (session?.activeWhiskey?.state !== "rating_open") {
      navigation.replace("Waiting");
    }
  }, [session?.activeWhiskey?.state]);

  const loadExistingRating = async () => {
    try {
      const data = await api.getRating(participant.id, whiskey.id);
      if (data.rating) {
        setExistingRating(data.rating);
        setNoseScore(data.rating.nose_score || 5);
        setPalateScore(data.rating.palate_score || 5);
        setFinishScore(data.rating.finish_score || 5);
      }
    } catch (error) {
      console.error("Error loading rating:", error);
    }
  };

  const handleSubmit = async () => {
    if (!whiskey || !participant) return;

    setSubmitting(true);
    try {
      await api.submitRating({
        participantId: participant.id,
        whiskeyId: whiskey.id,
        noseScore: Math.round(noseScore),
        palateScore: Math.round(palateScore),
        finishScore: Math.round(finishScore),
      });

      Alert.alert("Success", "Rating submitted!", [
        { text: "OK", onPress: () => navigation.replace("Waiting") },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to submit rating");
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
    <View style={styles.container}>
      <Text style={styles.title}>{whiskey.name}</Text>
      <Text style={styles.distillery}>{whiskey.distillery}</Text>
      {whiskey.region && <Text style={styles.region}>{whiskey.region}</Text>}

      <View style={styles.ratingSection}>
        <Text style={styles.label}>Nose</Text>
        <Slider
          value={noseScore}
          onValueChange={setNoseScore}
          minimumValue={0}
          maximumValue={10}
          step={0.5}
        />
        <Text style={styles.score}>{Math.round(noseScore)}</Text>
      </View>

      <View style={styles.ratingSection}>
        <Text style={styles.label}>Palate</Text>
        <Slider
          value={palateScore}
          onValueChange={setPalateScore}
          minimumValue={0}
          maximumValue={10}
          step={0.5}
        />
        <Text style={styles.score}>{Math.round(palateScore)}</Text>
      </View>

      <View style={styles.ratingSection}>
        <Text style={styles.label}>Finish</Text>
        <Slider
          value={finishScore}
          onValueChange={setFinishScore}
          minimumValue={0}
          maximumValue={10}
          step={0.5}
        />
        <Text style={styles.score}>{Math.round(finishScore)}</Text>
      </View>

      <TouchableOpacity
        style={styles.submitButton}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>Submit Rating</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20,
    paddingTop: 60,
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
    marginBottom: 40,
  },
  ratingSection: {
    marginBottom: 30,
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
  },
  score: {
    fontSize: 32,
    color: colors.accent,
    textAlign: "center",
    marginTop: 8,
    fontWeight: "bold",
  },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 18,
    marginTop: 30,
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
});
