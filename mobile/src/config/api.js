// API Configuration
// For physical devices, replace 'localhost' with your computer's IP address
// Find your IP: macOS: ifconfig | grep "inet " | grep -v 127.0.0.1
// Example: '192.168.1.100'

import Constants from 'expo-constants';

// MANUAL OVERRIDE: Set your computer's IP address here if auto-detection doesn't work
// Leave as null to use auto-detection
const MANUAL_IP = '192.168.1.48'; // Your computer's local IP address

// Try to get the local IP from Expo, fallback to localhost
const getLocalIP = () => {
  // Manual override takes precedence
  if (MANUAL_IP) {
    return MANUAL_IP;
  }
  
  // If running in Expo Go, try to extract IP from hostUri
  if (Constants.expoConfig?.hostUri) {
    const hostUri = Constants.expoConfig.hostUri;
    const ipMatch = hostUri.match(/\d+\.\d+\.\d+\.\d+/);
    if (ipMatch) {
      return ipMatch[0];
    }
  }
  
  // Fallback: use localhost (works for iOS simulator/Android emulator)
  // For physical devices, set MANUAL_IP above
  return 'localhost';
};

const LOCAL_IP = getLocalIP();
const BACKEND_PORT = 3001;

export const API_BASE_URL = __DEV__ 
  ? `http://${LOCAL_IP}:${BACKEND_PORT}/api`
  : 'https://your-backend-url.com/api';

export const SOCKET_URL = __DEV__
  ? `http://${LOCAL_IP}:${BACKEND_PORT}`
  : 'https://your-backend-url.com';
