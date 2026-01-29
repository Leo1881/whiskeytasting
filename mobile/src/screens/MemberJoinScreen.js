import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSession } from '../context/SessionContext';

export default function MemberJoinScreen() {
  const [displayName, setDisplayName] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();
  const route = useRoute();
  const { joinAsParticipant } = useSession();

  useEffect(() => {
    // If we came from QR scanner or deep link, set the session ID
    if (route.params?.scannedSessionId) {
      setSessionId(route.params.scannedSessionId);
    } else if (route.params?.sessionId) {
      setSessionId(route.params.sessionId);
    }
  }, [route.params]);

  const handleScanQR = () => {
    navigation.navigate('QRScanner');
  };

  const handleJoin = async () => {
    if (!displayName.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    if (!sessionId.trim()) {
      Alert.alert('Error', 'Please enter a session ID or scan a QR code');
      return;
    }

    setLoading(true);
    try {
      await joinAsParticipant(sessionId.trim(), displayName.trim());
      navigation.replace('Waiting');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to join session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Join Tasting</Text>
      <Text style={styles.subtitle}>Enter your name and session details</Text>
      
      <Text style={styles.label}>Your Name</Text>
      <TextInput
        style={styles.input}
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="Enter your name"
        placeholderTextColor="#666"
        autoCapitalize="words"
      />

      <Text style={styles.label}>Session ID</Text>
      <TextInput
        style={styles.input}
        value={sessionId}
        onChangeText={setSessionId}
        placeholder="Enter session ID or scan QR code"
        placeholderTextColor="#666"
        autoCapitalize="none"
      />

      <TouchableOpacity
        style={[styles.button, styles.scanButton]}
        onPress={handleScanQR}
      >
        <Text style={styles.buttonText}>📷 Scan QR Code</Text>
      </TouchableOpacity>

      {sessionId.trim() && displayName.trim() && (
        <TouchableOpacity
          style={[styles.button, styles.joinButton]}
          onPress={handleJoin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Join Session</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginBottom: 40,
  },
  label: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#333',
  },
  button: {
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    width: '100%',
    marginTop: 20,
  },
  scanButton: {
    backgroundColor: '#4a4a4a',
  },
  joinButton: {
    backgroundColor: '#8B4513',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
