import pg from 'pg';
const { Pool } = pg;


const DATABASE_URL = process.env.DATABASE_URL!;
export const pool = new Pool({ connectionString: DATABASE_URL });


export async function query<T = any>(text: string, params?: any[]): Promise<{ rows: T[] }>{
const client = await pool.connect();
try {
const res = await client.query(text, params);
return { rows: res.rows as T[] };
} finally {
client.release();
}
}


export async function runMigrations(){
// wczytujemy pojedynczy plik SQL (001_init.sql)
const fs = await import('node:fs/promises');
const path = await import('node:path');
const sql = await fs.readFile(path.join(process.cwd(), 'migrations', '001_init.sql'), 'utf8');
await query(sql);
}