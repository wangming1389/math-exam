ALTER TABLE math_exams ADD COLUMN IF NOT EXISTS shuffle_questions boolean NOT NULL DEFAULT false;
ALTER TABLE math_exams ADD COLUMN IF NOT EXISTS shuffle_options boolean NOT NULL DEFAULT false;
