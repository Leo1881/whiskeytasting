import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import Slider from "../components/Slider";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function ResultsScreen() {
  const [stats, setStats] = useState(null);
  const [valueScore, setValueScore] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [existingRating, setExistingRating] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigation = useNavigation();
  const { session, participant } = useSession();

  const whiskey = session?.activeWhiskey;

  useEffect(() => {
    if (whiskey && participant) {
      loadStats();
      loadExistingRating();
    }
  }, [whiskey, participant]);

  useEffect(() => {
    if (session?.activeWhiskey?.state !== "revealed") {
      navigation.replace("Waiting");
    }
  }, [session?.activeWhiskey?.state]);

  const loadStats = async () => {
    try {
      const data = await api.getWhiskeyStats(whiskey.id);
      setStats(data.stats);
      setLoading(false);
    } catch (error) {
      console.error("Error loading stats:", error);
      setLoading(false);
    }
  };

  const loadExistingRating = async () => {
    try {
      const data = await api.getRating(participant.id, whiskey.id);
      if (data.rating) {
        setExistingRating(data.rating);
        if (data.rating.value_score !== null) {
          setValueScore(data.rating.value_score);
        }
      }
    } catch (error) {
      console.error("Error loading rating:", error);
    }
  };

  const handleSubmitValue = async () => {
    if (!existingRating) return;

    setSubmitting(true);
    try {
      await api.submitValueScore(existingRating.id, Math.round(valueScore));
      Alert.alert("Success", "Value rating submitted!");
      await loadExistingRating();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to submit value rating");
    } finally {
      setSubmitting(false);
    }
  };

  if (!whiskey || loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const qualityScore = existingRating
    ? (existingRating.nose_score +
        existingRating.palate_score +
        existingRating.finish_score) /
      3
    : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{whiskey.name}</Text>
      <Text style={styles.distillery}>{whiskey.distillery}</Text>

      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Club Avg Quality</Text>
            <Text style={styles.statValue}>
              {stats.avgQuality ? stats.avgQuality.toFixed(1) : "N/A"}
            </Text>
          </View>

          {qualityScore !== null && (
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Your Quality</Text>
              <Text style={styles.statValue}>{qualityScore.toFixed(1)}</Text>
            </View>
          )}

          {stats.avgPriceGuess && (
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Avg Price Guess</Text>
              <Text style={styles.statValue}>
                ZAR {stats.avgPriceGuess.toFixed(2)}
              </Text>
            </View>
          )}

          {stats.minPriceGuess && stats.maxPriceGuess && (
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Price Range</Text>
              <Text style={styles.statValue}>
                ZAR {stats.minPriceGuess.toFixed(2)} -{" "}
                {stats.maxPriceGuess.toFixed(2)}
              </Text>
            </View>
          )}

          <View style={[styles.statBox, styles.actualPriceBox]}>
            <Text style={styles.statLabel}>Actual Price</Text>
            <Text style={styles.actualPrice}>
              ZAR {parseFloat(whiskey.actual_price_zar).toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      {existingRating && existingRating.value_score === null && (
        <View style={styles.valueSection}>
          <Text style={styles.valueLabel}>Value for Money</Text>
          <Slider
            value={valueScore}
            onValueChange={setValueScore}
            minimumValue={0}
            maximumValue={10}
            step={0.5}
          />
          <Text style={styles.score}>{Math.round(valueScore)}</Text>
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmitValue}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Value Rating</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {existingRating && existingRating.value_score !== null && (
        <View style={styles.completedSection}>
          <Text style={styles.completedText}>✓ Value rating submitted</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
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
    marginBottom: 40,
  },
  statsContainer: {
    marginBottom: 30,
  },
  statBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actualPriceBox: {
    borderColor: colors.accent,
    borderWidth: 2,
  },
  statLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 28,
    color: colors.textDark,
    fontWeight: "bold",
  },
  actualPrice: {
    fontSize: 36,
    color: colors.accent,
    fontWeight: "bold",
  },
  valueSection: {
    marginTop: 20,
    marginBottom: 40,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  valueLabel: {
    ...typography.h3,
    marginBottom: 12,
  },
  score: {
    fontSize: 32,
    color: colors.accent,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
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
  completedSection: {
    marginTop: 20,
    padding: 20,
    backgroundColor: colors.surface,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  completedText: {
    ...typography.bodyLarge,
    color: colors.accent,
  },
});
