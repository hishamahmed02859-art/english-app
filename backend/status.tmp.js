const { Client } = require('pg');
const c = new Client({ connectionString: process.env.DATABASE_URL });
(async () => {
  await c.connect();
  const today = await c.query(
    `SELECT count(*)::int AS n FROM lessons
      WHERE source = 'long-track'
        AND (created_at AT TIME ZONE 'Africa/Cairo')::date = (now() AT TIME ZONE 'Africa/Cairo')::date`,
  );
  console.log('long-track created today (Cairo):', today.rows[0].n);
  const per = await c.query(
    `SELECT l.code,
            count(le.id) FILTER (WHERE le.source = 'long-track')::int AS long_track,
            count(le.id) FILTER (WHERE le.source = 'seed')::int AS seed,
            count(le.id)::int AS total
       FROM levels l LEFT JOIN lessons le ON le.level_id = l.id
      GROUP BY l.code ORDER BY l.code`,
  );
  console.log(per.rows.map((x) => `${x.code}: long=${x.long_track} seed=${x.seed} total=${x.total}`).join('\n'));
  const latest = await c.query(
    `SELECT le."order", le.title_en, length(le.content_ar) AS ar, length(le.content_en) AS en,
            (SELECT count(*)::int FROM tasks t WHERE t.lesson_id = le.id) AS tasks
       FROM lessons le JOIN levels l ON l.id = le.level_id
      WHERE le.source = 'long-track' ORDER BY le."order" DESC LIMIT 6`,
  );
  console.log('latest:', latest.rows.map((r) => `#${r.order} ${r.title_en} ar=${r.ar} en=${r.en} tasks=${r.tasks}`).join(' | ') || 'none');
  await c.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
