# Whiskey Club App

Private mobile app for a 12-person whiskey club to rate, guess prices, and track tastings.

## Tech Stack

- **Frontend**: React Native (Expo)
- **Backend**: Node.js + Express
- **Database**: PostgreSQL
- **Real-time**: Socket.io

## Project Structure

```
tastingroom/
├── mobile/          # React Native app
├── backend/         # Express API server
└── README.md
```

## Quick Start

### Prerequisites
- Node.js (v18+)
- PostgreSQL
- Expo CLI (`npm install -g expo-cli`)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create PostgreSQL database:
```bash
createdb whiskey_club
```

4. Create `.env` file:
```bash
cp .env.example .env
# Edit .env with your database URL
```

5. Run database migrations:
```bash
npm run migrate
```

6. Start the server:
```bash
npm run dev
```

Server runs on `http://localhost:3001`

### Mobile App Setup

1. Navigate to mobile directory:
```bash
cd mobile
```

2. Install dependencies:
```bash
npm install
```

3. Update API configuration in `src/config/api.js`:
   - For local development, use your computer's IP address (not `localhost`)
   - Example: `http://192.168.1.100:3001/api`

4. Start Expo:
```bash
npm start
```

5. Scan QR code with Expo Go app or press `i` (iOS) / `a` (Android)

## Features

- ✅ Admin-controlled tasting sessions
- ✅ Real-time rating and price guessing
- ✅ Results reveal with club averages
- ✅ Tasting history
- ✅ Mobile-first, dark mode UI
- ✅ QR code for easy session joining
- ✅ State machine for whiskey progression
- ✅ Late joiner support

## Usage Flow

### Admin
1. Open app → "Admin: Create Session"
2. Create tasting → Add whiskeys
3. Control session → Start rating → Close rating → Reveal → Next whiskey

### Members
1. Open app → Enter name and session ID (or scan QR)
2. Wait for rating phase → Rate whiskey (nose, palate, finish)
3. Wait for price guess → Enter price guess
4. View results → Rate value for money
5. Repeat for next whiskey

## API Documentation

See `backend/README.md` for detailed API documentation.

## Mobile App Documentation

See `mobile/README.md` for mobile app details.
