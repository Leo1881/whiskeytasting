-- Migration: Update rating scale from 0-10 to 1-5
-- Run this if you have an existing database

-- Update the check constraints for rating scores
ALTER TABLE ratings
DROP CONSTRAINT IF EXISTS ratings_nose_score_check;

ALTER TABLE ratings
DROP CONSTRAINT IF EXISTS ratings_palate_score_check;

ALTER TABLE ratings
DROP CONSTRAINT IF EXISTS ratings_finish_score_check;

ALTER TABLE ratings
ADD CONSTRAINT ratings_nose_score_check CHECK (nose_score >= 1 AND nose_score <= 5);

ALTER TABLE ratings
ADD CONSTRAINT ratings_palate_score_check CHECK (palate_score >= 1 AND palate_score <= 5);

ALTER TABLE ratings
ADD CONSTRAINT ratings_finish_score_check CHECK (finish_score >= 1 AND finish_score <= 5);

-- Note: Existing data with scores > 5 will need to be manually adjusted or deleted
-- You may want to scale existing scores: new_score = ROUND((old_score / 10) * 5)
