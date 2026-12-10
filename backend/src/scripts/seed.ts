import { z } from 'zod';
import { closePool, query } from '../config/db';
import { env } from '../config/env';
import { descriptorFor } from '../data/cefr';
import { CURRICULUM } from '../data/curriculum';
import { levelOrder } from '../services/curriculum';
import { aiConfigured, chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, LESSON_CONTENT_AGENT, systemMessage, userMessage } from '../services/prompts';
import { chunkTranscript, fetchTranscript } from '../services/youtube';
import { COURSE_VIDEO_ID, VIDEO_LEVEL_CHAPTERS, formatTimestamp } from '../data/videoChapters';

const aiLessonSchema = z.object({
  title_ar: z.string().min(3),
  title_en: z.string().min(3),
  content_ar: z.string().min(40),
  content_en: z.string().min(40),
  task_prompt_ar: z.string().min(5),
  task_prompt_en: z.string().min(5),
  task_type: z.enum(['writing', 'speaking', 'reading', 'listening', 'quiz']),
  ai_grading_criteria: z.string().min(5),
});

interface LessonOverride {
  titleAr: string;
  titleEn: string;
  contentAr: string;
  contentEn: string;
  taskPromptAr: string;
  taskPromptEn: string;
  taskType: 'writing' | 'speaking' | 'reading' | 'listening' | 'quiz';
  criteria: string;
  startSec: number;
  endSec: number;
}

/**
 * Turns the 100-hour video transcript into lesson content with the AI.
 * Any failure (no key, YouTube refusing the transcript, bad JSON) leaves the
 * built-in curriculum in place, so the seed always finishes.
 */
async function buildOverrides(): Promise<Map<string, LessonOverride>> {
  const overrides = new Map<string, LessonOverride>();

  if (!aiConfigured) {
    console.log('[seed] AI is not configured, so the built-in curriculum is used');
    return overrides;
  }

  const segments = await fetchTranscript(env.YOUTUBE_VIDEO_ID);
  if (!segments) {
    console.log('[seed] transcript unavailable, so the built-in curriculum is used');
    return overrides;
  }

  const chunks = chunkTranscript(segments, 600);
  console.log(`[seed] transcript split into ${chunks.length} chunks of about 10 minutes`);

  let chunkIndex = 0;
  for (const level of CURRICULUM) {
    for (const lesson of level.lessons) {
      const chunk = chunks[chunkIndex];
      chunkIndex += 1;
      if (!chunk) continue;
      try {
        const payload = await chatJSON<unknown>(
          [
            systemMessage(LESSON_CONTENT_AGENT(lesson.titleAr, lesson.titleEn, chunk.text)),
            userMessage('اكتب الدرس الآن بالشكل المطلوب.'),
          ],
          { temperature: 0.6, jsonReminder: JSON_ONLY_REMINDER, interactive: false, maxTokens: 1400 },
        );
        const parsed = aiLessonSchema.parse(payload);
        overrides.set(`${level.code}:${lesson.titleEn}`, {
          titleAr: parsed.title_ar,
          titleEn: parsed.title_en,
          contentAr: parsed.content_ar,
          contentEn: parsed.content_en,
          taskPromptAr: parsed.task_prompt_ar,
          taskPromptEn: parsed.task_prompt_en,
          taskType: parsed.task_type,
          criteria: parsed.ai_grading_criteria,
          startSec: chunk.startSec,
          endSec: chunk.endSec,
        });
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        console.warn(`[seed] AI content failed for ${level.code} / ${lesson.titleEn}: ${reason}`);
      }
    }
  }

  console.log(`[seed] ${overrides.size} lessons generated from the transcript`);
  return overrides;
}

async function main(): Promise<void> {
  const overrides = await buildOverrides();
  let lessonCount = 0;
  let taskCount = 0;

  for (const [levelIndex, level] of CURRICULUM.entries()) {
    const descriptor = descriptorFor(level.code);
    const levels = await query<{ id: number }>(
      `INSERT INTO levels (code, title_ar, title_en, description_ar, description_en, "order")
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (code) DO UPDATE
         SET title_ar = EXCLUDED.title_ar,
             title_en = EXCLUDED.title_en,
             description_ar = EXCLUDED.description_ar,
             description_en = EXCLUDED.description_en,
             "order" = EXCLUDED."order"
       RETURNING id`,
      [
        level.code,
        level.titleAr,
        level.titleEn,
        `${level.descriptionAr}\n${descriptor.canDoAr}`,
        `${level.descriptionEn}\n${descriptor.canDoEn}`,
        levelOrder(level.code),
      ],
    );
    const levelId = levels.rows[0].id;

    for (const [lessonIndex, lesson] of level.lessons.entries()) {
      const override = overrides.get(`${level.code}:${lesson.titleEn}`);
      const values = {
        titleAr: override?.titleAr ?? lesson.titleAr,
        titleEn: override?.titleEn ?? lesson.titleEn,
        contentAr: override?.contentAr ?? lesson.contentAr,
        contentEn: override?.contentEn ?? lesson.contentEn,
        startSec: override?.startSec ?? 0,
        endSec: override?.endSec ?? 0,
        order: lessonIndex + 1,
      };

      const existing = await query<{ id: number }>(
        'SELECT id FROM lessons WHERE level_id = $1 AND "order" = $2',
        [levelId, values.order],
      );

      let lessonId: number;
      if (existing.rows[0]) {
        lessonId = existing.rows[0].id;
        await query(
          `UPDATE lessons
              SET title_ar = $2, title_en = $3, content_ar = $4, content_en = $5,
                  video_id = $6, video_start_sec = $7, video_end_sec = $8, is_locked = $9,
                  source = 'seed'
            WHERE id = $1`,
          [
            lessonId,
            values.titleAr,
            values.titleEn,
            values.contentAr,
            values.contentEn,
            env.YOUTUBE_VIDEO_ID,
            values.startSec,
            values.endSec,
            values.order > 1,
          ],
        );
      } else {
        const inserted = await query<{ id: number }>(
          `INSERT INTO lessons
            (level_id, title_ar, title_en, content_ar, content_en, video_id, video_start_sec, video_end_sec, "order", is_locked, source)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'seed')
           RETURNING id`,
          [
            levelId,
            values.titleAr,
            values.titleEn,
            values.contentAr,
            values.contentEn,
            env.YOUTUBE_VIDEO_ID,
            values.startSec,
            values.endSec,
            values.order,
            values.order > 1,
          ],
        );
        lessonId = inserted.rows[0].id;
      }
      lessonCount += 1;

      // A lesson may set more than one task, so the main task plus any extra skills it
      // teaches are written here. The main task keeps the first row it already had.
      const lessonTasks = [lesson.task, ...(lesson.extraTasks ?? [])];
      for (const [taskIndex, task] of lessonTasks.entries()) {
      const taskValues = {
        type: taskIndex === 0 ? override?.taskType ?? task.type : task.type,
        promptAr: taskIndex === 0 ? override?.taskPromptAr ?? task.promptAr : task.promptAr,
        promptEn: taskIndex === 0 ? override?.taskPromptEn ?? task.promptEn : task.promptEn,
        correctAnswer: task.correctAnswer,
        criteria: taskIndex === 0 ? override?.criteria ?? task.criteria : task.criteria,
      };

      const existingTask =
        taskIndex === 0
          ? await query<{ id: number }>(
              'SELECT id FROM tasks WHERE lesson_id = $1 ORDER BY id ASC LIMIT 1',
              [lessonId],
            )
          : await query<{ id: number }>(
              'SELECT id FROM tasks WHERE lesson_id = $1 AND type = $2 ORDER BY id ASC LIMIT 1',
              [lessonId, taskValues.type],
            );
      if (existingTask.rows[0]) {
        await query(
          `UPDATE tasks
              SET type = $2, prompt_ar = $3, prompt_en = $4, correct_answer = $5, ai_grading_criteria = $6
            WHERE id = $1`,
          [
            existingTask.rows[0].id,
            taskValues.type,
            taskValues.promptAr,
            taskValues.promptEn,
            taskValues.correctAnswer,
            taskValues.criteria,
          ],
        );
      } else {
        await query(
          `INSERT INTO tasks (lesson_id, type, prompt_ar, prompt_en, correct_answer, ai_grading_criteria)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            lessonId,
            taskValues.type,
            taskValues.promptAr,
            taskValues.promptEn,
            taskValues.correctAnswer,
            taskValues.criteria,
          ],
        );
      }
      taskCount += 1;
      }
    }
  }

  // The course video, once per level it actually covers: the video's own description
  // marks the level chapters, and C2 is not in the video at all, so it gets no row.
  for (const chapter of VIDEO_LEVEL_CHAPTERS) {
    await query(
      `INSERT INTO videos (youtube_id, url, title, level_id, notes)
       SELECT $1::text, $2::text, $3::text, l.id, $4::text
         FROM levels l
        WHERE l.code = $5::text
          AND NOT EXISTS (
            SELECT 1 FROM videos v WHERE v.youtube_id = $1::text AND v.level_id = l.id
          )`,
      [
        COURSE_VIDEO_ID,
        `https://www.youtube.com/watch?v=${COURSE_VIDEO_ID}&t=${chapter.startSeconds}s`,
        `${chapter.code} - ${chapter.titleAr}`,
        `Chapter ${formatTimestamp(chapter.startSeconds)} to ${formatTimestamp(chapter.endSeconds)} of the 100-hour course video, from its own description.`,
        chapter.code,
      ],
    );
  }

  const counts = await query<{ levels: number; lessons: number; tasks: number }>(
    `SELECT (SELECT COUNT(*) FROM levels)::int AS levels,
            (SELECT COUNT(*) FROM lessons)::int AS lessons,
            (SELECT COUNT(*) FROM tasks)::int AS tasks`,
  );
  const summary = counts.rows[0];
  console.log(
    `[seed] wrote ${lessonCount} lessons and ${taskCount} tasks; database now has ${summary.levels} levels, ${summary.lessons} lessons, ${summary.tasks} tasks`,
  );

  // A level may hold any number of lessons: drop only the shipped lessons that are now
  // beyond the end of the curriculum, and never touch the ones the owner added himself.
  for (const level of CURRICULUM) {
    // Generated lessons from an older plan are ours too, so they are pruned with the
    // seeded ones: leaving them behind kept topics that the level no longer teaches.
    // A lesson a learner has already worked on is never deleted.
    const pruned = await query<{ title_en: string }>(
      `DELETE FROM lessons
        WHERE source IN ('seed', 'generated', 'long-track')
          AND level_id = (SELECT id FROM levels WHERE code = $1)
          AND "order" > $2
          AND NOT EXISTS (
            SELECT 1 FROM user_lesson_progress p WHERE p.lesson_id = lessons.id
          )
        RETURNING title_en`,
      [level.code, level.lessons.length],
    );
    if (pruned.rows.length > 0) {
      console.log(`[seed] ${level.code}: removed ${pruned.rows.length} lessons past the end of the curriculum`);
    }
  }

  // A level that has left the ladder (C2) is removed from the programme completely,
  // so it stops showing up in /levels, the placement bank or the dashboard.
  const ladderCodes = CURRICULUM.map((level) => level.code);
  const removed = await query<{ code: string }>(
    'DELETE FROM levels WHERE code <> ALL($1::text[]) RETURNING code',
    [ladderCodes],
  );
  if (removed.rows.length > 0) {
    console.log(`[seed] removed levels that are no longer on the ladder: ${removed.rows.map((r) => r.code).join(', ')}`);
  }

  // A0 is the ladder's first level and its lessons may not be built yet, so it is
  // allowed to exist empty; every other level must be seeded.
  const emptyLevels = await query<{ code: string }>(
    `SELECT l.code FROM levels l
      WHERE l.code <> 'A0'
        AND NOT EXISTS (SELECT 1 FROM lessons ls WHERE ls.level_id = l.id)`,
  );
  if (emptyLevels.rows.length > 0) {
    throw new Error(`Seed left these levels without lessons: ${emptyLevels.rows.map((r) => r.code).join(', ')}`);
  }
}

main()
  .then(async () => {
    await closePool();
  })
  .catch(async (error) => {
    console.error('[seed] failed', error);
    await closePool();
    process.exit(1);
  });
