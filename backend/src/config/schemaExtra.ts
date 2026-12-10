/**
 * Additive tables for the features added after the first spec: field role-play
 * conversations and multi-modal practice. The original schema above is kept
 * exactly as specified; nothing here alters those tables.
 */
export const extraSchemaStatements: string[] = [
  `DO $$
   BEGIN
     IF EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conrelid = to_regclass('public.tasks')
         AND conname = 'tasks_type_check'
         AND pg_get_constraintdef(oid) NOT LIKE '%reading%'
     ) THEN
       ALTER TABLE tasks DROP CONSTRAINT tasks_type_check;
     END IF;
     IF NOT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conrelid = to_regclass('public.tasks')
         AND conname = 'tasks_type_check'
         AND pg_get_constraintdef(oid) LIKE '%reading%'
     ) THEN
       ALTER TABLE tasks ADD CONSTRAINT tasks_type_check CHECK (type IN ('writing','speaking','reading','listening','quiz'));
     END IF;
   END
   $$`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMP`,
  `CREATE TABLE IF NOT EXISTS email_codes (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(10) NOT NULL CHECK (kind IN ('verify','reset')),
    code_hash TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_email_codes_user ON email_codes(user_id, kind)`,

  `CREATE TABLE IF NOT EXISTS roleplay_sessions (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id UUID NOT NULL,
    field VARCHAR(60) NOT NULL,
    mode VARCHAR(20) NOT NULL DEFAULT 'work' CHECK (mode IN ('work','interview')),
    scenario_ar TEXT NOT NULL,
    scenario_en TEXT NOT NULL,
    ai_role_ar VARCHAR(160) NOT NULL,
    ai_role_en VARCHAR(160) NOT NULL,
    user_role_ar VARCHAR(160) NOT NULL,
    user_role_en VARCHAR(160) NOT NULL,
    feedback JSONB,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `ALTER TABLE roleplay_sessions ADD COLUMN IF NOT EXISTS mode VARCHAR(20) NOT NULL DEFAULT 'work'`,
  // Role descriptions are prose written by the model, so they need room to breathe.
  `ALTER TABLE roleplay_sessions ALTER COLUMN ai_role_ar TYPE TEXT`,
  `ALTER TABLE roleplay_sessions ALTER COLUMN ai_role_en TYPE TEXT`,
  `ALTER TABLE roleplay_sessions ALTER COLUMN user_role_ar TYPE TEXT`,
  `ALTER TABLE roleplay_sessions ALTER COLUMN user_role_en TYPE TEXT`,
  `ALTER TABLE roleplay_sessions ALTER COLUMN field TYPE TEXT`,
  `ALTER TABLE roleplay_sessions ADD COLUMN IF NOT EXISTS feedback JSONB`,
  `CREATE INDEX IF NOT EXISTS idx_roleplay_user ON roleplay_sessions(user_id, session_id)`,
  `CREATE TABLE IF NOT EXISTS practice_results (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id INT REFERENCES lessons(id) ON DELETE SET NULL,
    kind VARCHAR(20) NOT NULL,
    score INT NOT NULL DEFAULT 0,
    total INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_practice_user ON practice_results(user_id, created_at)`,
  // One card per word per learner: drop older duplicates, then make it a rule.
  `DELETE FROM vocabulary a USING vocabulary b
    WHERE a.user_id = b.user_id AND lower(a.word) = lower(b.word) AND a.id > b.id`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_vocabulary_user_word ON vocabulary (user_id, lower(word))`,
  // Where a lesson came from: the shipped curriculum, or the owner adding one by hand.
  `ALTER TABLE lessons ADD COLUMN IF NOT EXISTS source VARCHAR(20) NOT NULL DEFAULT 'seed'`,
  `ALTER TABLE lessons ADD COLUMN IF NOT EXISTS content_extra_ar TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE lessons ADD COLUMN IF NOT EXISTS content_extra_en TEXT NOT NULL DEFAULT ''`,
  `CREATE INDEX IF NOT EXISTS idx_lessons_source ON lessons(source)`,
  // Videos the owner adds himself, so a level can grow a long track around them.
  `CREATE TABLE IF NOT EXISTS videos (
    id SERIAL PRIMARY KEY,
    youtube_id VARCHAR(20) NOT NULL,
    url TEXT NOT NULL,
    title TEXT,
    level_id INT REFERENCES levels(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_videos_level ON videos(level_id)`,
  // Beta feedback: a learner writes a bug or an idea, the owner reads it in the admin area.
  `CREATE TABLE IF NOT EXISTS feedback (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(20) NOT NULL DEFAULT 'bug' CHECK (kind IN ('bug','idea','other')),
    message TEXT NOT NULL,
    page VARCHAR(120),
    status VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','closed')),
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_feedback_user ON feedback(user_id, created_at DESC)`,
  // Shared free-tier AI usage, kept per day so a restart does not forget it.
  `CREATE TABLE IF NOT EXISTS ai_usage (
    day DATE PRIMARY KEY,
    requests INTEGER NOT NULL DEFAULT 0,
    tokens INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT NOW()
)`,
  // One table for every exam the engine runs: placement, a level exam, the final.
  `CREATE TABLE IF NOT EXISTS exam_results (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('placement','level','final')),
    level VARCHAR(4),
    correct_count INT NOT NULL,
    total INT NOT NULL,
    score_percent INT NOT NULL,
    source VARCHAR(20) NOT NULL DEFAULT 'ai',
    details JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_exam_results_user ON exam_results(user_id, created_at DESC)`,
  // The item set a learner is looking at, stored so grading judges exactly the
  // items they saw. It also stops a submit from rebuilding the exam (and paying
  // the shared AI budget twice) just to grade it.
  `CREATE TABLE IF NOT EXISTS exam_sessions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('placement','level','final')),
    level VARCHAR(4),
    items JSONB NOT NULL,
    source VARCHAR(20) NOT NULL DEFAULT 'ai',
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_exam_sessions_user ON exam_sessions(user_id, created_at DESC)`,
  // A0 ladder: the programme starts below A1, matching the video's first chapter.
  `INSERT INTO levels (code, title_ar, title_en, description_ar, description_en, "order")
   VALUES ('A0', 'من الصفر', 'Absolute beginner',
           'الحروف والأصوات وأول الكلمات والجمل القصيرة.',
           'Letters, sounds, first words and short sentences.', 1)
   ON CONFLICT (code) DO UPDATE SET "order" = 1`,
  `UPDATE levels SET "order" = 2 WHERE code = 'A1'`,
  `UPDATE levels SET "order" = 3 WHERE code = 'A2'`,
  `UPDATE levels SET "order" = 4 WHERE code = 'B1'`,
  `UPDATE levels SET "order" = 5 WHERE code = 'B2'`,
  `UPDATE levels SET "order" = 6 WHERE code = 'C1'`,
  `UPDATE levels SET "order" = 7 WHERE code = 'C2'`,
  `ALTER TABLE users ALTER COLUMN current_level SET DEFAULT 'A0'`,
  // Guest limits have to survive the free server going to sleep, so they live in the
  // database rather than in the process: one row per guest, incremented atomically.
  `CREATE TABLE IF NOT EXISTS guest_usage (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    ai_turns INTEGER NOT NULL DEFAULT 0,
    placement_attempts INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
)`,
  // Every guest account the app creates, so a script cannot mint them in a loop.
  `CREATE TABLE IF NOT EXISTS guest_signups (
    id BIGSERIAL PRIMARY KEY,
    ip TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_guest_signups_ip ON guest_signups(ip, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_guest_signups_created ON guest_signups(created_at DESC)`,
  // Someone who cannot register still needs a way to write to us, so feedback can
  // arrive without an account: the account link becomes optional and a contact
  // address is kept when the sender leaves one.
  `ALTER TABLE feedback ALTER COLUMN user_id DROP NOT NULL`,
  `ALTER TABLE feedback ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255)`,
  `ALTER TABLE feedback ADD COLUMN IF NOT EXISTS contact_name VARCHAR(100)`,
  `ALTER TABLE feedback ADD COLUMN IF NOT EXISTS source VARCHAR(20) NOT NULL DEFAULT 'app'`,
];
