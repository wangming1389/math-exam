CREATE TABLE IF NOT EXISTS math_exams (
  id text PRIMARY KEY, title text NOT NULL, subtitle text NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 90 CHECK (duration_minutes BETWEEN 1 AND 300),
  question_count integer NOT NULL, published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0, questions jsonb NOT NULL, source_file text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS math_attempts (
  id uuid PRIMARY KEY, exam_id text NOT NULL REFERENCES math_exams(id),
  owner_hash text NOT NULL, student_name text NOT NULL, student_class text NOT NULL,
  exam_title text NOT NULL, questions jsonb NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(), deadline_at timestamptz NOT NULL,
  submitted_at timestamptz, submission_reason text CHECK (submission_reason IN ('manual','timeout')),
  answers jsonb NOT NULL DEFAULT '{}', grades jsonb, score numeric(4,2),
  reviewed boolean NOT NULL DEFAULT false, revision integer NOT NULL DEFAULT 0,
  reviewed_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS math_attempts_owner_idx ON math_attempts(owner_hash, started_at DESC);
CREATE INDEX IF NOT EXISTS math_attempts_submitted_idx ON math_attempts(submitted_at DESC);
CREATE INDEX IF NOT EXISTS math_attempts_deadline_idx ON math_attempts(deadline_at) WHERE submitted_at IS NULL;
CREATE TABLE IF NOT EXISTS math_admin_sessions (token_hash text PRIMARY KEY, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS math_rate_limits (key text PRIMARY KEY, count integer NOT NULL, reset_at timestamptz NOT NULL);
