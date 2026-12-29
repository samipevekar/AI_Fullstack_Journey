import pg from "pg";

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

const result = await db.query("select count(*) from chunks");
console.log(result.rows);

await db.end();