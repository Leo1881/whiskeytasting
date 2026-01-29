import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import api from "../services/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function HistoryScreen() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await api.getSessionHistory();
      setSessions(data.sessions || []);
    } catch (error) {
      console.error("Error loading history:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString() +
      " " +
      date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Tasting History</Text>

      {sessions.length === 0 ? (
        <Text style={styles.emptyText}>No past tastings</Text>
      ) : (
        sessions.map((session) => (
          <TouchableOpacity
            key={session.id}
            style={styles.sessionCard}
            onPress={async () => {
              // Load session details
              const data = await api.getSession(session.id);
              // Navigate to results view (you can expand this)
            }}
          >
            <Text style={styles.sessionDate}>
              {formatDate(session.created_at)}
            </Text>
            <Text style={styles.sessionStatus}>Status: {session.status}</Text>
            <Text style={styles.sessionCreator}>
              Created by: {session.created_by}
            </Text>
          </TouchableOpacity>
        ))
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
  emptyText: {
    ...typography.bodyLarge,
    color: colors.textTertiary,
    textAlign: "center",
    marginTop: 40,
  },
  sessionCard: {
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
  sessionDate: {
    ...typography.bodyLarge,
    fontWeight: "bold",
    color: colors.textDark,
    marginBottom: 8,
  },
  sessionStatus: {
    ...typography.body,
    color: colors.accent,
    marginBottom: 4,
  },
  sessionCreator: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
});
