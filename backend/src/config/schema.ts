/**
 * Database schema. These statements are executed literally by src/scripts/migrate.ts,
 * in the order they appear here.
 */
export const schemaStatements: string[] = [
  `CREATE EXTENSION IF NOT EXISTS "pgcrypto"`,
  `CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    ui_language VARCHAR(5) DEFAULT 'ar' CHECK (ui_language IN ('ar','en')),
    current_level VARCHAR(5) DEFAULT 'A0',
    placement_done BOOLEAN DEFAULT FALSE,
    xp INT DEFAULT 0,
    streak_days INT DEFAULT 0,
    last_active DATE,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX idx_users_email ON users(email)`,
  `CREATE TABLE levels (
    id SERIAL PRIMARY KEY,
    code VARCHAR(5) UNIQUE NOT NULL,
    title_ar VARCHAR(100) NOT NULL,
    title_en VARCHAR(100) NOT NULL,
    description_ar TEXT,
    description_en TEXT,
    "order" INT NOT NULL
)`,
  `CREATE TABLE lessons (
    id SERIAL PRIMARY KEY,
    level_id INT NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
    title_ar VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    content_ar TEXT NOT NULL,
    content_en TEXT NOT NULL,
    video_id VARCHAR(20) DEFAULT 'nSrjNHK6slw',
    video_start_sec INT NOT NULL DEFAULT 0,
    video_end_sec INT NOT NULL DEFAULT 0,
    "order" INT NOT NULL,
    is_locked BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX idx_lessons_level ON lessons(level_id, "order")`,
  `CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    lesson_id INT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('writing','speaking','reading','listening','quiz')),
    prompt_ar TEXT NOT NULL,
    prompt_en TEXT NOT NULL,
    correct_answer TEXT,
    ai_grading_criteria TEXT NOT NULL
)`,
  `CREATE TABLE user_lesson_progress (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id INT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed')),
    score INT DEFAULT 0,
    completed_at TIMESTAMP,
    UNIQUE(user_id, lesson_id)
)`,
  `CREATE TABLE user_task_progress (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id INT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','completed')),
    user_answer TEXT,
    ai_feedback TEXT,
    completed_at TIMESTAMP,
    UNIQUE(user_id, task_id)
)`,
  `CREATE TABLE vocabulary (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word VARCHAR(100) NOT NULL,
    translation_ar VARCHAR(255) NOT NULL,
    example_sentence TEXT,
    next_review_date DATE DEFAULT CURRENT_DATE,
    interval_days INT DEFAULT 1,
    ease_factor FLOAT DEFAULT 2.5,
    repetitions INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX idx_vocab_review ON vocabulary(user_id, next_review_date)`,
  `CREATE TABLE conversations (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id UUID NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user','assistant')),
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX idx_conv_session ON conversations(user_id, session_id, created_at)`,
  `CREATE TABLE daily_tasks (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_description_ar TEXT NOT NULL,
    task_description_en TEXT NOT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','completed')),
    related_lesson_id INT REFERENCES lessons(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW()
)`,
  `CREATE INDEX idx_daily_user_date ON daily_tasks(user_id, due_date)`,
  `CREATE TABLE placement_results (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level_determined VARCHAR(5) NOT NULL,
    details JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
)`,
];
