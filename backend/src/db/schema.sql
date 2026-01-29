-- Whiskey Club App Database Schema

-- Tasting Sessions
CREATE TABLE IF NOT EXISTS tasting_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'setup' CHECK (status IN ('setup', 'active', 'completed'))
);

-- Whiskeys
CREATE TABLE IF NOT EXISTS whiskeys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tasting_session_id UUID NOT NULL REFERENCES tasting_sessions(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    name VARCHAR(255) NOT NULL,
    distillery VARCHAR(255) NOT NULL,
    region VARCHAR(255),
    abv DECIMAL(5,2),
    actual_price_zar DECIMAL(10,2),
    state VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'rating_open', 'price_guess_open', 'revealed', 'completed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tasting_session_id, order_index)
);

-- Participants
CREATE TABLE IF NOT EXISTS participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tasting_session_id UUID NOT NULL REFERENCES tasting_sessions(id) ON DELETE CASCADE,
    display_name VARCHAR(255) NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tasting_session_id, display_name)
);

-- Ratings
CREATE TABLE IF NOT EXISTS ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    whiskey_id UUID NOT NULL REFERENCES whiskeys(id) ON DELETE CASCADE,
    nose_score INTEGER CHECK (nose_score >= 1 AND nose_score <= 5),
    palate_score INTEGER CHECK (palate_score >= 1 AND palate_score <= 5),
    finish_score INTEGER CHECK (finish_score >= 1 AND finish_score <= 5),
    value_score INTEGER CHECK (value_score >= 0 AND value_score <= 10),
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(participant_id, whiskey_id)
);

-- Price Guesses
CREATE TABLE IF NOT EXISTS price_guesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    whiskey_id UUID NOT NULL REFERENCES whiskeys(id) ON DELETE CASCADE,
    guessed_price_zar DECIMAL(10,2) NOT NULL,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(participant_id, whiskey_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_whiskeys_session ON whiskeys(tasting_session_id);
CREATE INDEX IF NOT EXISTS idx_whiskeys_state ON whiskeys(state);
CREATE INDEX IF NOT EXISTS idx_participants_session ON participants(tasting_session_id);
CREATE INDEX IF NOT EXISTS idx_ratings_whiskey ON ratings(whiskey_id);
CREATE INDEX IF NOT EXISTS idx_ratings_participant ON ratings(participant_id);
CREATE INDEX IF NOT EXISTS idx_price_guesses_whiskey ON price_guesses(whiskey_id);
CREATE INDEX IF NOT EXISTS idx_price_guesses_participant ON price_guesses(participant_id);
