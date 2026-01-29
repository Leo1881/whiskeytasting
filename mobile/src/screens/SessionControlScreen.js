import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import QRCodeDisplay from "../components/QRCodeDisplay";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function SessionControlScreen() {
  const [loading, setLoading] = useState(false);
  const [qrExpanded, setQrExpanded] = useState(false);
  const [selectedWhiskeyId, setSelectedWhiskeyId] = useState(null);
  const [completionStats, setCompletionStats] = useState(null);
  const navigation = useNavigation();
  const { session, refreshSession } = useSession();

  useEffect(() => {
    const interval = setInterval(() => {
      refreshSession();
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Fetch completion stats for active whiskey
  useEffect(() => {
    const activeWhiskey = getActiveWhiskey();
    if (
      activeWhiskey &&
      session?.participants &&
      session.participants.length > 0
    ) {
      const fetchStats = async () => {
        try {
          const response = await api.getWhiskeyStats(activeWhiskey.id);
          const totalParticipants = session.participants.length;

          // Get ratings count - filter out null scores
          const ratingsCount =
            response.ratings?.filter((r) => r.nose_score !== null).length || 0;

          // Get price guesses count - check multiple possible locations
          let priceGuessesArray = [];
          if (response.priceGuesses && Array.isArray(response.priceGuesses)) {
            priceGuessesArray = response.priceGuesses;
          } else if (response.data && response.data.priceGuesses) {
            priceGuessesArray = response.data.priceGuesses;
          } else if (response.stats && response.stats.priceGuesses) {
            priceGuessesArray = response.stats.priceGuesses;
          }

          const priceGuessesCount = priceGuessesArray.length;

          setCompletionStats({
            totalParticipants,
            ratingsSubmitted: ratingsCount,
            priceGuessesSubmitted: priceGuessesCount,
            allRatingsComplete:
              ratingsCount === totalParticipants && totalParticipants > 0,
            allPriceGuessesComplete:
              priceGuessesCount === totalParticipants && totalParticipants > 0,
          });
        } catch (error) {
          console.error("Error fetching completion stats:", error.message);
          setCompletionStats(null);
        }
      };

      fetchStats();
      const statsInterval = setInterval(fetchStats, 2000);
      return () => clearInterval(statsInterval);
    } else {
      setCompletionStats(null);
    }
  }, [session, selectedWhiskeyId]);

  const getActiveWhiskey = () => {
    if (!session?.whiskeys) return null;
    // If a whiskey is selected, use that one
    if (selectedWhiskeyId) {
      const selected = session.whiskeys.find((w) => w.id === selectedWhiskeyId);
      if (selected) return selected;
    }
    // Otherwise, find the currently active one (in progress)
    return (
      session.whiskeys.find(
        (w) => w.state !== "pending" && w.state !== "completed",
      ) || session.whiskeys.find((w) => w.state === "pending")
    );
  };

  const handleSelectWhiskey = (whiskeyId) => {
    setSelectedWhiskeyId(whiskeyId);
  };

  const getStateLabel = (state) => {
    const labels = {
      pending: "Pending",
      rating_open: "Rating Open",
      price_guess_open: "Price Guess Open",
      revealed: "Revealed",
      completed: "Completed",
    };
    return labels[state] || state;
  };

  const handleStartSession = async () => {
    if (!session) return;

    setLoading(true);
    try {
      await api.updateSessionStatus(session.id, "active");
      await refreshSession();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to start session");
    } finally {
      setLoading(false);
    }
  };

  const updateWhiskeyState = async (whiskeyId, newState) => {
    setLoading(true);
    try {
      await api.updateWhiskeyState(whiskeyId, newState);
      await refreshSession();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to update state");
    } finally {
      setLoading(false);
    }
  };

  const activeWhiskey = getActiveWhiskey();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {session && (
        <View>
          <View style={styles.qrBox}>
            <TouchableOpacity
              style={styles.qrHeader}
              onPress={() => setQrExpanded(!qrExpanded)}
            >
              <Text style={styles.qrTitle}>Share with Members</Text>
              <Text style={styles.expandIcon}>{qrExpanded ? "▲" : "▼"}</Text>
            </TouchableOpacity>
            {qrExpanded && (
              <View style={styles.qrContent}>
                <Text style={styles.qrSubtitle}>
                  Scan this QR code to join the session
                </Text>
                <QRCodeDisplay value={session.id} size={220} />
                <Text style={styles.sessionIdLabel}>Session ID:</Text>
                <Text style={styles.sessionIdText} selectable>
                  {session.id}
                </Text>
              </View>
            )}
          </View>

          {session.participants && session.participants.length > 0 && (
            <View style={styles.participantsBox}>
              <Text style={styles.participantsTitle}>
                Participants ({session.participants.length})
              </Text>
              {session.participants.map((participant, index) => (
                <View
                  key={participant.id || index}
                  style={[
                    styles.participantItem,
                    index > 0 && styles.participantItemWithTopBorder,
                  ]}
                >
                  <Text style={styles.participantName}>
                    {participant.display_name || participant.displayName}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Start Session Button - Show when session is in setup status */}
      {session?.status === "setup" && (
        <View style={styles.startSessionBox}>
          <Text style={styles.startSessionTitle}>Ready to Start?</Text>
          <Text style={styles.startSessionSubtitle}>
            {session.participants?.length || 0} participant
            {(session.participants?.length || 0) !== 1 ? "s" : ""} joined
          </Text>
          <TouchableOpacity
            style={styles.startSessionButton}
            onPress={handleStartSession}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.startSessionButtonText}>Start Session</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Whiskeys List - Show when session is active */}
      {session?.status === "active" && session?.whiskeys && (
        <View style={styles.whiskeyList}>
          <Text style={styles.listTitle}>Whiskeys to Taste</Text>
          {session.whiskeys.map((whiskey) => {
            const isSelected = selectedWhiskeyId === whiskey.id;
            const isActive = whiskey.id === activeWhiskey?.id;
            return (
              <TouchableOpacity
                key={whiskey.id}
                style={[
                  styles.whiskeyItem,
                  isActive && styles.activeItem,
                  isSelected && !isActive && styles.selectedItem,
                ]}
                onPress={() => handleSelectWhiskey(whiskey.id)}
              >
                <View style={styles.whiskeyItemContent}>
                  <Text style={styles.itemName}>
                    {whiskey.order_index}. {whiskey.name}
                  </Text>
                  <Text style={styles.itemDistillery}>
                    {whiskey.distillery}
                  </Text>
                </View>
                <Text style={styles.itemState}>
                  {getStateLabel(whiskey.state)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Current Whiskey Controls - Show when session is active and there's a selected/active whiskey */}
      {session?.status === "active" && activeWhiskey && (
        <View style={styles.activeWhiskeyBox}>
          <Text style={styles.activeTitle}>
            {selectedWhiskeyId && selectedWhiskeyId !== activeWhiskey?.id
              ? "Selected Whiskey"
              : "Current Whiskey"}
          </Text>
          <Text style={styles.whiskeyName}>{activeWhiskey.name}</Text>
          <Text style={styles.whiskeyDistillery}>
            {activeWhiskey.distillery}
          </Text>
          <Text style={styles.stateLabel}>
            State: {getStateLabel(activeWhiskey.state)}
          </Text>

          {/* Completion Status */}
          {completionStats && (
            <View style={styles.completionBox}>
              <Text style={styles.completionTitle}>Completion Status</Text>

              <View style={styles.completionRow}>
                <Text style={styles.completionLabel}>Ratings:</Text>
                <Text
                  style={[
                    styles.completionValue,
                    completionStats.allRatingsComplete &&
                      styles.completionValueComplete,
                  ]}
                >
                  {completionStats.ratingsSubmitted} /{" "}
                  {completionStats.totalParticipants}
                </Text>
                {completionStats.allRatingsComplete && (
                  <Text style={styles.completionCheck}>✓</Text>
                )}
              </View>

              <View style={styles.completionRow}>
                <Text style={styles.completionLabel}>Price Guesses:</Text>
                <Text
                  style={[
                    styles.completionValue,
                    completionStats.allPriceGuessesComplete &&
                      styles.completionValueComplete,
                  ]}
                >
                  {completionStats.priceGuessesSubmitted} /{" "}
                  {completionStats.totalParticipants}
                </Text>
                {completionStats.allPriceGuessesComplete && (
                  <Text style={styles.completionCheck}>✓</Text>
                )}
              </View>

              {completionStats.allRatingsComplete &&
                completionStats.allPriceGuessesComplete && (
                  <Text style={styles.allCompleteText}>
                    All participants have submitted!
                  </Text>
                )}
            </View>
          )}

          <View style={styles.controls}>
            {activeWhiskey.state === "pending" && (
              <TouchableOpacity
                style={styles.controlButton}
                onPress={() => {
                  updateWhiskeyState(activeWhiskey.id, "rating_open");
                  setSelectedWhiskeyId(null); // Clear selection after starting
                }}
                disabled={loading}
              >
                <Text style={styles.controlButtonText}>Start Rating</Text>
              </TouchableOpacity>
            )}

            {activeWhiskey.state === "rating_open" && (
              <TouchableOpacity
                style={styles.controlButton}
                onPress={() => updateWhiskeyState(activeWhiskey.id, "revealed")}
                disabled={loading}
              >
                <Text style={styles.controlButtonText}>
                  Complete Submissions
                </Text>
              </TouchableOpacity>
            )}

            {activeWhiskey.state === "price_guess_open" && (
              <TouchableOpacity
                style={styles.controlButton}
                onPress={() => updateWhiskeyState(activeWhiskey.id, "revealed")}
                disabled={loading}
              >
                <Text style={styles.controlButtonText}>Reveal Results</Text>
              </TouchableOpacity>
            )}

            {activeWhiskey.state === "revealed" && (
              <TouchableOpacity
                style={styles.controlButton}
                onPress={() => {
                  updateWhiskeyState(activeWhiskey.id, "completed");
                  setSelectedWhiskeyId(null); // Clear selection after completing
                  // Check if all whiskeys are completed
                  const allCompleted = session.whiskeys.every(
                    (w) => w.state === "completed",
                  );
                  if (allCompleted) {
                    api.updateSessionStatus(session.id, "completed");
                  }
                }}
                disabled={loading}
              >
                <Text style={styles.controlButtonText}>Complete Whiskey</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.accent} />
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
  },
  title: {
    ...typography.h2,
    marginBottom: 20,
  },
  activeWhiskeyBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: colors.accent,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  activeTitle: {
    fontSize: 18,
    color: colors.accent,
    marginBottom: 12,
    fontWeight: "600",
  },
  whiskeyName: {
    ...typography.h3,
    color: colors.textDark,
    marginBottom: 4,
  },
  whiskeyDistillery: {
    ...typography.bodyLarge,
    color: colors.textTertiary,
    marginBottom: 12,
  },
  stateLabel: {
    ...typography.body,
    color: colors.accent,
    marginBottom: 20,
  },
  controls: {
    marginTop: 10,
  },
  controlButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  controlButtonText: {
    ...typography.button,
  },
  whiskeyList: {
    marginTop: 20,
  },
  listTitle: {
    ...typography.h3,
    marginBottom: 12,
  },
  whiskeyItem: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  activeItem: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  selectedItem: {
    borderWidth: 2,
    borderColor: "#B87333",
    borderStyle: "dashed",
  },
  itemName: {
    ...typography.body,
    color: colors.textDark,
    fontWeight: "600",
  },
  itemDistillery: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginTop: 4,
  },
  whiskeyItemContent: {
    flex: 1,
  },
  itemState: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  startSessionBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.accent,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  startSessionTitle: {
    ...typography.h3,
    color: "#B87333",
    marginBottom: 8,
  },
  startSessionSubtitle: {
    ...typography.body,
    color: colors.textDark,
    marginBottom: 20,
  },
  startSessionButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  startSessionButtonText: {
    ...typography.button,
  },
  loading: {
    marginTop: 20,
    alignItems: "center",
  },
  qrBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: colors.accent,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  qrHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  qrTitle: {
    ...typography.h3,
    color: colors.accent,
  },
  expandIcon: {
    fontSize: 24,
    color: colors.accent,
    fontWeight: "bold",
  },
  qrContent: {
    alignItems: "center",
    marginTop: 16,
  },
  qrSubtitle: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: 20,
    textAlign: "center",
  },
  sessionIdLabel: {
    ...typography.bodySmall,
    marginTop: 16,
    marginBottom: 4,
  },
  sessionIdText: {
    fontSize: 12,
    color: colors.textDark,
    fontFamily: "monospace",
    textAlign: "center",
  },
  participantsBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  participantsTitle: {
    ...typography.h3,
    color: "#B87333",
    marginBottom: 12,
  },
  participantItem: {
    paddingVertical: 8,
  },
  participantItemWithTopBorder: {
    borderTopWidth: 0.5,
    borderTopColor: colors.borderLight,
  },
  participantName: {
    ...typography.body,
    color: colors.textDark,
  },
  completionBox: {
    backgroundColor: colors.surfaceDark,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  completionTitle: {
    ...typography.h3,
    color: colors.accent,
    marginBottom: 12,
    textAlign: "center",
  },
  completionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  completionLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  completionValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  completionValueComplete: {
    color: colors.success,
  },
  completionCheck: {
    fontSize: 20,
    color: colors.success,
    marginLeft: 8,
  },
  allCompleteText: {
    ...typography.body,
    color: colors.success,
    textAlign: "center",
    marginTop: 8,
    fontWeight: "600",
  },
});
