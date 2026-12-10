const { Client } = require('pg');
const c = new Client({ connectionString: process.env.DATABASE_URL });
(async () => {
  await c.connect();
  const r = await c.query(`SELECT le."order", le.title_ar, le.title_en, le.content_ar, le.content_en,
      t.type, t.prompt_ar, t.prompt_en, t.ai_grading_criteria
    FROM lessons le LEFT JOIN tasks t ON t.lesson_id=le.id JOIN levels l ON l.id=le.level_id
    WHERE l.code='A1' AND le.source='long-track' ORDER BY le."order"`);
  for (const x of r.rows) {
    console.log(`#${x.order} ${x.title_en} / ${x.title_ar} [${x.type}] en=${x.content_en.length} ar=${x.content_ar.length}`);
    console.log('=== EN ===\n' + x.content_en);
    console.log('=== AR ===\n' + x.content_ar);
    console.log('=== TASK EN: ' + x.prompt_en);
    console.log('=== TASK AR: ' + x.prompt_ar);
    console.log('=== CRITERIA: ' + x.ai_grading_criteria);
  }
  await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});
