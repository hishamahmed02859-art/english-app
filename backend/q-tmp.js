const { Client } = require('pg');
(async () => {
  const c = new Client({ connectionString: 'postgresql://neondb_owner:npg_qKOumGFUJM67@ep-damp-shape-bgph9xp8.c-9.eu-central-1.aws.neon.tech/neondb?sslmode=require' });
  await c.connect();
  const before = await c.query(`SELECT id, email, created_at FROM users ORDER BY created_at`);
  console.log('users before:', before.rows.map(r => r.email).join(', '));
  const del = await c.query(`DELETE FROM users WHERE email IN ('flow.probe.1210@example.com','hisham.ahmed02859+audit1210@gmail.com') RETURNING email`);
  console.log('deleted:', del.rows.map(r => r.email).join(', '));
  const after = await c.query(`SELECT email FROM users ORDER BY created_at`);
  console.log('users after:', after.rows.map(r => r.email).join(', '));
  const lv = await c.query(`SELECT l.code, l."order", count(ls.id)::int AS lessons FROM levels l LEFT JOIN lessons ls ON ls.level_id=l.id GROUP BY 1,2 ORDER BY l."order"`);
  console.log('levels:', lv.rows.map(r => `${r.code}#${r.order}:${r.lessons}`).join(' '));
  await c.end();
})();
