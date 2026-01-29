# Whiskey Club Backend

Express API server with PostgreSQL database and Socket.io for real-time updates.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file (copy from `.env.example`):
```bash
PORT=3001
DATABASE_URL=postgresql://localhost:5432/whiskey_club
NODE_ENV=development
```

3. Create the database:
```bash
createdb whiskey_club
```

4. Run migrations:
```bash
npm run migrate
```

5. Start the server:
```bash
npm run dev
```

The server will run on `http://localhost:3001`

## API Endpoints

### Tastings
- `GET /api/tastings/active` - Get active session
- `POST /api/tastings` - Create new session
- `GET /api/tastings/:id` - Get session by ID
- `PATCH /api/tastings/:id/status` - Update session status
- `GET /api/tastings` - Get all sessions (history)

### Whiskeys
- `POST /api/whiskeys` - Create whiskey
- `PATCH /api/whiskeys/:id/state` - Update whiskey state
- `GET /api/whiskeys/:id/stats` - Get whiskey statistics

### Participants
- `POST /api/participants` - Join session
- `GET /api/participants/:id` - Get participant

### Ratings
- `POST /api/ratings` - Submit rating
- `PATCH /api/ratings/:id/value` - Submit value score
- `GET /api/ratings/participant/:participantId/whiskey/:whiskeyId` - Get rating

### Price Guesses
- `POST /api/price-guesses` - Submit price guess
- `GET /api/price-guesses/participant/:participantId/whiskey/:whiskeyId` - Get price guess

## Socket.io Events

### Client → Server
- `join-session` - Join a session room

### Server → Client
- `session-created` - New session created
- `session-updated` - Session updated
- `whiskey-added` - New whiskey added
- `whiskey-state-changed` - Whiskey state changed
- `participant-joined` - New participant joined
- `rating-submitted` - Rating submitted
- `price-guess-submitted` - Price guess submitted
- `value-score-submitted` - Value score submitted
