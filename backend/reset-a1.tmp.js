const { Client } = require('pg');
const c = new Client({ connectionString: process.env.DATABASE_URL });
(async () => {
  await c.connect();
  const before = await c.query(
    `SELECT count(*)::int AS n FROM lessons le JOIN levels l ON l.id = le.level_id
      WHERE l.code = 'A1' AND le.source = 'long-track'`,
  );
  const del = await c.query(
    `DELETE FROM lessons le USING levels l
      WHERE l.id = le.level_id AND l.code = 'A1' AND le.source = 'long-track'
      RETURNING le.id`,
  );
  console.log(`long-track A1 before: ${before.rows[0].n}, deleted: ${del.rowCount}`);
  const after = await c.query(
    `SELECT l.code, count(le.id)::int AS n FROM levels l
       LEFT JOIN lessons le ON le.level_id = l.id
      GROUP BY l.code ORDER BY l.code`,
  );
  console.log('per level:', after.rows.map((x) => `${x.code}:${x.n}`).join(' '));
  await c.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
