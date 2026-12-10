const { Client } = require('pg');
const c = new Client({ connectionString: process.env.DATABASE_URL });
const order = Number(process.argv[2] || 7);
(async () => {
  await c.connect();
  const r = await c.query(
    `SELECT le."order", le.title_ar, le.title_en, le.content_ar, le.content_en,
            le.content_extra_ar, le.content_extra_en,
            t.type, t.prompt_ar, t.prompt_en, t.ai_grading_criteria
       FROM lessons le JOIN levels l ON l.id = le.level_id
       LEFT JOIN tasks t ON t.lesson_id = le.id
      WHERE l.code = 'A1' AND le.source = 'long-track' AND le."order" = $1`,
    [order],
  );
  for (const x of r.rows) {
    console.log(`#${x.order} ${x.title_en} / ${x.title_ar} [${x.type}]`);
    console.log('--- EN ---\n' + x.content_en);
    console.log('--- AR ---\n' + x.content_ar);
    console.log('--- EXTRA EN: ' + (x.content_extra_en || '(none)'));
    console.log('--- EXTRA AR: ' + (x.content_extra_ar || '(none)'));
    console.log('--- TASK EN: ' + x.prompt_en);
    console.log('--- TASK AR: ' + x.prompt_ar);
    console.log('--- CRITERIA: ' + x.ai_grading_criteria);
  }
  await c.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
