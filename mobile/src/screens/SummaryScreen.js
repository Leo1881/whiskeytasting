import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function SummaryScreen() {
  const [stats, setStats] = useState(null);
  const [statsData, setStatsData] = useState(null);
  const [userRating, setUserRating] = useState(null);
  const [userPriceGuess, setUserPriceGuess] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigation = useNavigation();
  const { session, participant } = useSession();

  const whiskey = session?.activeWhiskey;

  useEffect(() => {
    if (whiskey && participant) {
      loadSummaryData();
    }
  }, [whiskey, participant]);

  useEffect(() => {
    // Only show summary when whiskey is revealed or completed
    // Navigate away if whiskey state is not ready for summary
    if (
      session?.activeWhiskey?.state === "pending" ||
      session?.activeWhiskey?.state === "rating_open" ||
      session?.activeWhiskey?.state === "price_guess_open"
    ) {
      navigation.replace("Waiting");
    }
  }, [session?.activeWhiskey?.state]);

  const loadSummaryData = async () => {
    try {
      setLoading(true);

      // Load overall stats
      const statsDataResponse = await api.getWhiskeyStats(whiskey.id);

      // Only log if priceGuesses is missing
      if (
        !statsDataResponse.priceGuesses ||
        !Array.isArray(statsDataResponse.priceGuesses)
      ) {
        console.log("WARNING: priceGuesses missing or invalid");
        console.log("Response keys:", Object.keys(statsDataResponse || {}));
        console.log("priceGuesses value:", statsDataResponse?.priceGuesses);
      }

      setStats(statsDataResponse.stats);
      setStatsData(statsDataResponse);

      // Load user's rating
      const ratingData = await api.getRating(participant.id, whiskey.id);
      if (ratingData.rating) {
        setUserRating(ratingData.rating);
      }

      // Load user's price guess
      const guessData = await api.getPriceGuess(participant.id, whiskey.id);
      if (guessData.priceGuess) {
        setUserPriceGuess(guessData.priceGuess);
      }

      setLoading(false);
    } catch (error) {
      console.error("Error loading summary data:", error);
      setLoading(false);
    }
  };

  const handleContinue = () => {
    // Check if there are more whiskeys to rate
    const allWhiskeys = session?.whiskeys || [];
    const remainingWhiskeys = allWhiskeys.filter(
      (w) => w.state !== "completed",
    );

    // If no more whiskeys to rate (all are completed), show thank you screen
    if (remainingWhiskeys.length === 0 && allWhiskeys.length > 0) {
      navigation.replace("ThankYou");
    } else {
      // Otherwise, go back to waiting for next whiskey
      navigation.replace("Waiting");
    }
  };

  if (!whiskey || loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const userQualityScore = userRating
    ? (
        (userRating.nose_score +
          userRating.palate_score +
          userRating.finish_score) /
        3
      ).toFixed(1)
    : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{whiskey.name}</Text>
      <Text style={styles.distillery}>{whiskey.distillery}</Text>

      {/* All Participants' Submissions - Compact Layout */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Individual Submissions</Text>

        {/* Create a map of participant_id to their data */}
        {(() => {
          const participantMap = new Map();

          // Add ratings
          if (statsData?.ratings) {
            statsData.ratings
              .filter((r) => r.nose_score !== null)
              .forEach((rating) => {
                const qualityScore = (
                  (rating.nose_score +
                    rating.palate_score +
                    rating.finish_score) /
                  3
                ).toFixed(1);
                participantMap.set(rating.participant_id, {
                  participant_id: rating.participant_id,
                  ...rating,
                  qualityScore,
                  displayName: rating.display_name,
                });
              });
          }

          // Add price guesses
          if (
            statsData?.priceGuesses &&
            Array.isArray(statsData.priceGuesses)
          ) {
            statsData.priceGuesses.forEach((guess) => {
              const existing = participantMap.get(guess.participant_id);
              if (existing) {
                existing.priceGuess = parseFloat(guess.guessed_price_zar || 0);
              } else {
                participantMap.set(guess.participant_id, {
                  displayName: guess.display_name || "Unknown",
                  priceGuess: parseFloat(guess.guessed_price_zar || 0),
                });
              }
            });
          }

          return Array.from(participantMap.entries()).map(
            ([participantId, data], index) => {
              const isCurrentUser = participantId === participant?.id;

              return (
                <View
                  key={data.id || `participant-${index}`}
                  style={[
                    styles.participantCard,
                    isCurrentUser && styles.currentUserCard,
                  ]}
                >
                  <View style={styles.participantHeader}>
                    <Text style={styles.participantName}>
                      {data.displayName}
                      {isCurrentUser && " (You)"}
                    </Text>
                    {data.qualityScore && (
                      <Text style={styles.qualityScoreCompact}>
                        Q: {data.qualityScore}/5
                      </Text>
                    )}
                  </View>

                  {data.nose_score !== undefined && (
                    <View style={styles.ratingsCompact}>
                      <Text style={styles.ratingCompact}>
                        Nose: {data.nose_score}
                      </Text>
                      <Text style={styles.ratingCompact}>
                        Palate: {data.palate_score}
                      </Text>
                      <Text style={styles.ratingCompact}>
                        Finish: {data.finish_score}
                      </Text>
                    </View>
                  )}

                  {data.priceGuess !== undefined && (
                    <Text style={styles.priceCompact}>
                      Price: ZAR {data.priceGuess.toFixed(2)}
                    </Text>
                  )}
                </View>
              );
            },
          );
        })()}
      </View>

      {/* Overall Stats */}
      {stats && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overall Results</Text>

          {stats.avgQuality && (
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Club Average Quality</Text>
              <Text style={styles.statValue}>
                {stats.avgQuality.toFixed(1)}/5
              </Text>
              <Text style={styles.statSubtext}>
                Based on {stats.participantCount || 0} ratings
              </Text>
            </View>
          )}

          {stats.avgPriceGuess && (
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Average Price Guess</Text>
              <Text style={styles.statValue}>
                ZAR {stats.avgPriceGuess.toFixed(2)}
              </Text>
              <Text style={styles.statSubtext}>
                Based on {statsData?.priceGuesses?.length || 0} guesses
              </Text>
            </View>
          )}

          {stats.minPriceGuess && stats.maxPriceGuess && (
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Price Range</Text>
              <Text style={styles.statValue}>
                ZAR {stats.minPriceGuess.toFixed(2)} -{" "}
                {stats.maxPriceGuess.toFixed(2)}
              </Text>
            </View>
          )}

          {/* Value Assessment */}
          {whiskey?.actual_price_zar && stats.avgPriceGuess && (
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Actual Price</Text>
              <Text style={styles.statValue}>
                ZAR {parseFloat(whiskey.actual_price_zar).toFixed(2)}
              </Text>
              {(() => {
                const actualPrice = parseFloat(whiskey.actual_price_zar);
                const avgGuess = stats.avgPriceGuess;
                const difference = avgGuess - actualPrice;
                const percentDiff = ((difference / actualPrice) * 100).toFixed(
                  1,
                );

                if (avgGuess < actualPrice) {
                  return (
                    <View>
                      <Text style={[styles.valueAssessment, styles.overpriced]}>
                        Overpriced
                      </Text>
                      <Text style={styles.statSubtext}>
                        Club guessed {Math.abs(percentDiff)}% lower
                      </Text>
                    </View>
                  );
                } else if (avgGuess > actualPrice) {
                  return (
                    <View>
                      <Text
                        style={[styles.valueAssessment, styles.valueForMoney]}
                      >
                        Value for Money
                      </Text>
                      <Text style={styles.statSubtext}>
                        Club guessed {percentDiff}% higher
                      </Text>
                    </View>
                  );
                } else {
                  return (
                    <Text style={[styles.valueAssessment, styles.fairPrice]}>
                      Fair Price
                    </Text>
                  );
                }
              })()}
            </View>
          )}
        </View>
      )}

      <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
        <Text style={styles.continueButtonText}>Continue</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingTop: 60,
    paddingBottom: 40,
  },
  title: {
    ...typography.h2,
    textAlign: "center",
    marginBottom: 4,
    fontSize: 28,
  },
  distillery: {
    ...typography.body,
    color: colors.accent,
    textAlign: "center",
    marginBottom: 24,
    fontSize: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.accent,
    marginBottom: 12,
    textAlign: "center",
    fontSize: 20,
  },
  participantCard: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  currentUserCard: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  participantHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  participantName: {
    ...typography.body,
    color: colors.textDark,
    fontWeight: "600",
    fontSize: 15,
    flex: 1,
  },
  qualityScoreCompact: {
    ...typography.bodySmall,
    color: colors.accent,
    fontWeight: "600",
    fontSize: 13,
  },
  ratingsCompact: {
    flexDirection: "row",
    marginBottom: 4,
  },
  ratingCompact: {
    ...typography.bodySmall,
    color: colors.textDark,
    fontSize: 13,
    marginRight: 12,
  },
  priceCompact: {
    ...typography.bodySmall,
    color: colors.accent,
    fontSize: 13,
    fontWeight: "600",
  },
  statCard: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: 4,
    fontSize: 12,
  },
  statValue: {
    fontSize: 22,
    color: colors.textDark,
    fontWeight: "bold",
    marginBottom: 2,
  },
  statSubtext: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    fontSize: 11,
  },
  valueAssessment: {
    ...typography.body,
    fontSize: 18,
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
  },
  overpriced: {
    color: "#e74c3c",
  },
  valueForMoney: {
    color: "#27ae60",
  },
  fairPrice: {
    color: colors.accent,
  },
  continueButton: {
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
  continueButtonText: {
    ...typography.button,
  },
  noDataText: {
    ...typography.body,
    color: colors.textTertiary,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: 12,
  },
});
