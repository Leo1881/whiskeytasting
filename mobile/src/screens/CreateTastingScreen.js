import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSession } from "../context/SessionContext";
import api from "../services/api";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

export default function CreateTastingScreen() {
  const [adminName, setAdminName] = useState("Lee");
  const [tastingName, setTastingName] = useState("");
  const [savedWhiskeys, setSavedWhiskeys] = useState([]);
  const [currentWhiskey, setCurrentWhiskey] = useState({
    name: "",
    distillery: "",
    region: "",
    abv: "",
    actualPriceZAR: "",
  });
  const [editingIndex, setEditingIndex] = useState(null);
  const [creating, setCreating] = useState(false);
  const navigation = useNavigation();
  const { createSession, session } = useSession();

  const updateCurrentWhiskey = (field, value) => {
    setCurrentWhiskey({ ...currentWhiskey, [field]: value });
  };

  const saveWhiskey = () => {
    if (!currentWhiskey.name.trim() || !currentWhiskey.distillery.trim()) {
      Alert.alert("Error", "Please enter at least name and distillery");
      return;
    }

    if (editingIndex !== null) {
      // Update existing whiskey
      const updated = [...savedWhiskeys];
      updated[editingIndex] = { ...currentWhiskey };
      setSavedWhiskeys(updated);
      setEditingIndex(null);
    } else {
      // Add new whiskey
      setSavedWhiskeys([...savedWhiskeys, { ...currentWhiskey }]);
    }

    // Reset form
    setCurrentWhiskey({
      name: "",
      distillery: "",
      region: "",
      abv: "",
      actualPriceZAR: "",
    });
  };

  const editWhiskey = (index) => {
    setCurrentWhiskey({ ...savedWhiskeys[index] });
    setEditingIndex(index);
  };

  const deleteWhiskey = (index) => {
    Alert.alert(
      "Delete Whiskey",
      "Are you sure you want to delete this whiskey?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            setSavedWhiskeys(savedWhiskeys.filter((_, i) => i !== index));
            if (editingIndex === index) {
              setEditingIndex(null);
              setCurrentWhiskey({
                name: "",
                distillery: "",
                region: "",
                abv: "",
                actualPriceZAR: "",
              });
            }
          },
        },
      ],
    );
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setCurrentWhiskey({
      name: "",
      distillery: "",
      region: "",
      abv: "",
      actualPriceZAR: "",
    });
  };

  const handleCreate = async () => {
    // Validate
    if (!adminName.trim()) {
      Alert.alert("Error", "Please enter an admin name");
      return;
    }

    if (!tastingName.trim()) {
      Alert.alert("Error", "Please enter a tasting name");
      return;
    }

    if (savedWhiskeys.length === 0) {
      Alert.alert(
        "Error",
        "Please add at least one whiskey with name and distillery",
      );
      return;
    }

    setCreating(true);
    try {
      let newSession = session;
      if (!session) {
        const sessionData = await createSession(
          adminName.trim(),
          tastingName.trim(),
        );
        newSession = sessionData;
      }

      // Create whiskeys
      for (let i = 0; i < savedWhiskeys.length; i++) {
        const w = savedWhiskeys[i];
        await api.createWhiskey({
          tastingSessionId: newSession.id,
          orderIndex: i + 1,
          name: w.name.trim(),
          distillery: w.distillery.trim(),
          region: w.region.trim() || null,
          abv: w.abv ? parseFloat(w.abv) : null,
          actualPriceZAR: w.actualPriceZAR
            ? parseFloat(w.actualPriceZAR)
            : null,
        });
      }

      // Activate session
      await api.updateSessionStatus(newSession.id, "active");

      Alert.alert("Success", "Tasting session created!", [
        { text: "OK", onPress: () => navigation.navigate("SessionControl") },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to create tasting");
    } finally {
      setCreating(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.sessionNameCard}>
        <Text style={[styles.label, styles.firstLabel]}>Admin</Text>
        <TextInput
          style={styles.input}
          value={adminName}
          onChangeText={setAdminName}
          placeholder="Enter admin name"
          placeholderTextColor="#999"
          autoCapitalize="words"
        />

        <Text style={styles.label}>Tasting Name</Text>
        <TextInput
          style={styles.input}
          value={tastingName}
          onChangeText={setTastingName}
          placeholder="e.g. Lee's single malt tasting"
          placeholderTextColor="#999"
          autoCapitalize="words"
        />
      </View>

      <Text style={styles.sectionTitle}>Whiskeys</Text>

      {/* Saved Whiskeys Cards */}
      {savedWhiskeys.length > 0 && (
        <View style={styles.savedWhiskeysContainer}>
          {savedWhiskeys.map((whiskey, index) => (
            <View key={index} style={styles.savedWhiskeyCard}>
              <Text style={styles.savedWhiskeyName} numberOfLines={1}>
                {whiskey.name}
              </Text>
              <Text style={styles.savedWhiskeyDistillery} numberOfLines={1}>
                {whiskey.distillery}
              </Text>
              <View style={styles.savedWhiskeyActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => editWhiskey(index)}
                >
                  <Text style={styles.editButtonText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteWhiskey(index)}
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Current Whiskey Form */}
      <View style={styles.whiskeyCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>
            {editingIndex !== null
              ? `Edit Whiskey ${editingIndex + 1}`
              : "Add Whiskey"}
          </Text>
          {editingIndex !== null && (
            <TouchableOpacity onPress={cancelEdit}>
              <Text style={styles.cancelButton}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.label, styles.firstLabel]}>Name *</Text>
        <TextInput
          style={styles.input}
          value={currentWhiskey.name}
          onChangeText={(value) => updateCurrentWhiskey("name", value)}
          placeholder="Whiskey name"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>Distillery *</Text>
        <TextInput
          style={styles.input}
          value={currentWhiskey.distillery}
          onChangeText={(value) => updateCurrentWhiskey("distillery", value)}
          placeholder="Distillery name"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>Region (optional)</Text>
        <TextInput
          style={styles.input}
          value={currentWhiskey.region}
          onChangeText={(value) => updateCurrentWhiskey("region", value)}
          placeholder="Region"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>ABV (optional)</Text>
        <TextInput
          style={styles.input}
          value={currentWhiskey.abv}
          onChangeText={(value) => updateCurrentWhiskey("abv", value)}
          placeholder="e.g. 40.5"
          placeholderTextColor="#999"
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Actual Price ZAR (optional)</Text>
        <TextInput
          style={styles.input}
          value={currentWhiskey.actualPriceZAR}
          onChangeText={(value) =>
            updateCurrentWhiskey("actualPriceZAR", value)
          }
          placeholder="e.g. 450.00"
          placeholderTextColor="#999"
          keyboardType="decimal-pad"
        />

        <TouchableOpacity style={styles.saveButton} onPress={saveWhiskey}>
          <Text style={styles.saveButtonText}>
            {editingIndex !== null ? "Update Whiskey" : "Save Whiskey"}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.createButton}
        onPress={handleCreate}
        disabled={creating}
      >
        {creating ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.createButtonText}>Create Session</Text>
        )}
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
    padding: 20,
  },
  title: {
    ...typography.h2,
    marginBottom: 8,
  },
  subtitle: {
    ...typography.bodySmall,
    marginBottom: 30,
  },
  sessionNameCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: 16,
  },
  whiskeyCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  cardTitle: {
    ...typography.h3,
    color: "#B87333",
  },
  removeButton: {
    color: colors.error,
    fontSize: 16,
  },
  cancelButton: {
    color: colors.textTertiary,
    fontSize: 16,
  },
  savedWhiskeysContainer: {
    marginBottom: 20,
  },
  savedWhiskeyCard: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    width: "100%",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  savedWhiskeyName: {
    ...typography.body,
    color: colors.textDark,
    fontWeight: "600",
    marginBottom: 4,
  },
  savedWhiskeyDistillery: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: 8,
  },
  savedWhiskeyActions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  editButton: {
    flex: 1,
    backgroundColor: colors.surfaceDark,
    borderRadius: 6,
    padding: 6,
    alignItems: "center",
    marginRight: 4,
  },
  editButtonText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
  },
  deleteButton: {
    flex: 1,
    backgroundColor: "#B87333",
    borderRadius: 6,
    padding: 6,
    alignItems: "center",
    marginLeft: 4,
  },
  deleteButtonText: {
    ...typography.bodySmall,
    color: "#ffffff",
  },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  saveButtonText: {
    ...typography.button,
  },
  label: {
    ...typography.label,
    color: colors.textDark,
    marginTop: 12,
    marginBottom: 8,
  },
  firstLabel: {
    marginTop: 0,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: colors.textDark,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  addButton: {
    backgroundColor: colors.surfaceDark,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addButtonText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  createButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 18,
    alignItems: "center",
    marginBottom: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  createButtonText: {
    ...typography.button,
  },
});
