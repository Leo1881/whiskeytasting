import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function ThankYouScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Thank You!</Text>
      <Text style={styles.message}>
        Thank you for participating in this tasting session.
      </Text>
      <Text style={styles.submessage}>We hope you enjoyed the experience!</Text>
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
  title: {
    ...typography.h1,
    color: colors.accent,
    marginBottom: 24,
    textAlign: "center",
  },
  message: {
    ...typography.bodyLarge,
    textAlign: "center",
    marginBottom: 16,
    color: colors.textPrimary,
  },
  submessage: {
    ...typography.body,
    textAlign: "center",
    color: colors.textSecondary,
  },
});
