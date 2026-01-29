import React from "react";
import { View, Text, StyleSheet } from "react-native";
import QRCodeSVG from "react-native-qrcode-svg";
import { SOCKET_URL } from "../config/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function QRCodeDisplay({ value, size = 200 }) {
  if (!value) return null;

  // Create web URL for members to access via browser
  // Use the same base URL as the API (SOCKET_URL)
  const webUrl = `${SOCKET_URL}/join/${value}`;

  return (
    <View style={styles.container}>
      <QRCodeSVG
        value={webUrl}
        size={size}
        backgroundColor={colors.surface}
        color={colors.textDark}
      />
      <Text style={styles.text}>Scan to join in browser</Text>
      <Text style={styles.sessionId}>{value}</Text>
      <Text style={styles.url} selectable>
        {webUrl}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    padding: 20,
  },
  text: {
    ...typography.body,
    marginTop: 16,
    marginBottom: 8,
  },
  sessionId: {
    ...typography.bodySmall,
    fontFamily: "monospace",
    marginTop: 8,
  },
  url: {
    color: colors.accent,
    fontSize: 10,
    marginTop: 8,
    textAlign: "center",
    fontFamily: "monospace",
  },
});
