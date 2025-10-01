import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';


export default async function kioskRoutes(fastify: FastifyInstance){
// Punch — serwer decyduje in/out wg ostatniego zdarzenia
const punchSchema = z.object({
employeeId: z.number().int().positive().optional(),
pin: z.string().optional(),
method: z.enum(['pin','list']).optional(),
kioskId: z.number().int().positive().optional(),
idempotencyKey: z.string().optional()
});


fastify.post('/api/kiosk/punch', async (req, reply) => {
const body = punchSchema.parse(req.body);


if(body.idempotencyKey){
const existing = await query('SELECT id, employee_id, type, ts FROM events WHERE idempotency_key=$1', [body.idempotencyKey]);
if(existing.rows[0]) return existing.rows[0];
}


let employeeId = body.employeeId;
if(!employeeId && body.pin){
const emp = (await query('SELECT id, pin_hash FROM employees WHERE active=true')).rows;
const found = await (async () => {
for(const e of emp){ if(e.pin_hash && await bcrypt.compare(body.pin!, e.pin_hash)) return e; }
return null;
})();
if(!found) return reply.code(404).send({ error: 'Employee not found' });
employeeId = found.id;
}
if(!employeeId) return reply.code(400).send({ error: 'employeeId or pin required' });


const last = (await query<{ type: 'in'|'out' }>('SELECT type FROM events WHERE employee_id=$1 ORDER BY ts DESC LIMIT 1', [employeeId])).rows[0];
const nextType: 'in'|'out' = last?.type === 'in' ? 'out' : 'in';


const { rows } = await query(
'INSERT INTO events(employee_id, type, kiosk_id, method, idempotency_key) VALUES($1,$2,$3,$4,$5) RETURNING id, employee_id, type, ts, kiosk_id',
[employeeId, nextType, body.kioskId ?? null, body.method ?? null, body.idempotencyKey ?? null]
);
return rows[0];
});


// Heartbeat kiosku
const hbSchema = z.object({ kioskId: z.number().int().positive().optional(), name: z.string().optional(), version: z.string().optional() });
fastify.post('/api/kiosk/heartbeat', async (req) => {
const body = hbSchema.parse(req.body);
if(body.kioskId){
await query('UPDATE kiosks SET last_heartbeat_at=now(), app_version=COALESCE($1, app_version) WHERE id=$2', [body.version ?? null, body.kioskId]);
return { ok: true };
} else {
const { rows } = await query('INSERT INTO kiosks(name, paired_at, last_heartbeat_at, app_version) VALUES($1, now(), now(), $2) RETURNING id', [body.name ?? null, body.version ?? null]);
return { kioskId: rows[0].id };
}
});
}