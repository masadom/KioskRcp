import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { verifyAdminJWT } from '../auth.js';


export default async function adminRoutes(fastify: FastifyInstance){
fastify.addHook('preHandler', verifyAdminJWT);


// Employees
fastify.get('/api/admin/employees', async () => {
const { rows } = await query('SELECT id, full_name, team, active, created_at FROM employees ORDER BY id');
return rows;
});


const createSchema = z.object({ full_name: z.string().min(1), pin: z.string().optional(), team: z.string().optional(), active: z.boolean().optional() });
fastify.post('/api/admin/employees', async (req) => {
const body = createSchema.parse(req.body);
const pinHash = body.pin ? await bcrypt.hash(body.pin, 10) : null;
const { rows } = await query('INSERT INTO employees(full_name, pin_hash, team, active) VALUES($1,$2,$3,COALESCE($4,true)) RETURNING id, full_name, team, active, created_at', [body.full_name, pinHash, body.team ?? null, body.active ?? true]);
return rows[0];
});


const updateSchema = z.object({ full_name: z.string().min(1).optional(), pin: z.string().optional(), team: z.string().optional(), active: z.boolean().optional() });
fastify.put('/api/admin/employees/:id', async (req) => {
const id = Number((req.params as any).id);
const body = updateSchema.parse(req.body);
const current = (await query('SELECT * FROM employees WHERE id=$1', [id])).rows[0];
const pinHash = body.pin ? await bcrypt.hash(body.pin, 10) : current?.pin_hash ?? null;
const { rows } = await query('UPDATE employees SET full_name=COALESCE($1, full_name), pin_hash=$2, team=COALESCE($3, team), active=COALESCE($4, active) WHERE id=$5 RETURNING id, full_name, team, active, created_at', [body.full_name ?? null, pinHash, body.team ?? null, body.active ?? null, id]);
return rows[0];
});


fastify.delete('/api/admin/employees/:id', async (req) => {
const id = Number((req.params as any).id);
await query('UPDATE employees SET active=false WHERE id=$1', [id]);
return { ok: true };
});


// Events (read-only listing + filtry)
fastify.get('/api/admin/events', async (req) => {
const q = req.query as any;
const clauses: string[] = [];
const params: any[] = [];
if(q.employeeId){ params.push(Number(q.employeeId)); clauses.push(`employee_id=$${params.length}`); }
if(q.from){ params.push(q.from); clauses.push(`ts >= $${params.length}`); }
if(q.to){ params.push(q.to); clauses.push(`ts < $${params.length}`); }
const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
const sql = `SELECT id, employee_id, type, ts, kiosk_id, method FROM events ${where} ORDER BY ts DESC LIMIT 1000`;
const { rows } = await query(sql, params);
return rows;
});
}