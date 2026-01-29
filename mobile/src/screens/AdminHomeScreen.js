import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function AdminHomeScreen() {
  const navigation = useNavigation();
  const { session, loadActiveSession } = useSession();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    setLoading(true);
    await loadActiveSession();
    setLoading(false);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#8B4513" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Admin Control</Text>

      {session ? (
        <View>
          <View style={styles.sessionInfo}>
            <Text style={styles.sessionText}>
              Active Session: {session.status}
            </Text>
            <Text style={styles.sessionText}>
              Whiskeys: {session.whiskeys?.length || 0}
            </Text>
            <Text style={styles.sessionText}>
              Participants: {session.participants?.length || 0}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate("SessionControl")}
          >
            <Text style={styles.buttonText}>Control Session</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={() => navigation.navigate("History")}
          >
            <Text style={styles.buttonText}>View History</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          <Text style={styles.noSessionText}>No active session</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate("CreateTasting")}
          >
            <Text style={styles.buttonText}>Create New Tasting</Text>
          </TouchableOpacity>
        </View>
      )}

      {!session && (
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={() => navigation.navigate("History")}
        >
          <Text style={styles.buttonText}>View History</Text>
        </TouchableOpacity>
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
    paddingTop: 20,
  },
  title: {
    ...typography.h2,
    marginBottom: 30,
    textAlign: "center",
  },
  sessionInfo: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sessionText: {
    ...typography.body,
    color: colors.textDark,
    marginBottom: 8,
  },
  noSessionText: {
    ...typography.bodyLarge,
    color: colors.textTertiary,
    textAlign: "center",
    marginBottom: 30,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 18,
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  secondaryButton: {
    backgroundColor: colors.surfaceDark,
  },
  buttonText: {
    ...typography.button,
  },
});
