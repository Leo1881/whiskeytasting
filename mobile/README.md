# Whiskey Club Mobile App

React Native mobile app built with Expo for the Whiskey Club tasting sessions.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Update API configuration in `src/config/api.js`:
```javascript
export const API_BASE_URL = 'http://YOUR_BACKEND_URL:3001/api';
export const SOCKET_URL = 'http://YOUR_BACKEND_URL:3001';
```

For local development, use your computer's IP address instead of `localhost`.

3. Start the Expo development server:
```bash
npm start
```

4. Scan the QR code with Expo Go app (iOS/Android) or press `i` for iOS simulator / `a` for Android emulator.

## Features

- **Join Screen**: Enter name and session ID to join
- **Admin Flow**: Create sessions, add whiskeys, control progression
- **Member Flow**: Rate whiskeys, guess prices, view results
- **Real-time Updates**: Automatic screen transitions based on session state
- **Dark Mode**: Mobile-first dark theme
- **QR Code**: Display session ID as QR code for easy joining

## Screens

- **JoinScreen**: Initial entry point
- **AdminHomeScreen**: Admin dashboard
- **CreateTastingScreen**: Create new tasting session
- **SessionControlScreen**: Control session progression
- **WaitingScreen**: Wait for next phase
- **RatingScreen**: Rate whiskey (nose, palate, finish)
- **PriceGuessScreen**: Guess whiskey price
- **ResultsScreen**: View results and rate value
- **HistoryScreen**: View past tastings

## Navigation Flow

### Admin
1. Join → Admin Home → Create Tasting → Session Control
2. Control whiskey progression through states

### Member
1. Join → Waiting → Rating → Price Guess → Results → Waiting (repeat)
