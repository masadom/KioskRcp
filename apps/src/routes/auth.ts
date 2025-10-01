import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { signAccessToken, signRefreshToken } from '../auth.js';


export default async function authRoutes(fastify: FastifyInstance){
const bodySchema = z.object({ email: z.string().email(), password: z.string().min(1) });


fastify.post('/api/admin/login', async (req, reply) => {
const body = bodySchema.parse(req.body);
const { rows } = await query<{ id:number; pass_hash:string; role:string }>('SELECT id, pass_hash, role FROM admins WHERE email=$1', [body.email]);
if(rows.length === 0) return reply.code(401).send({ error: 'Invalid credentials' });
const ok = await bcrypt.compare(body.password, rows[0].pass_hash);
if(!ok) return reply.code(401).send({ error: 'Invalid credentials' });
const access = signAccessToken(fastify, { sub: rows[0].id, role: rows[0].role });
const refresh = signRefreshToken(fastify, { sub: rows[0].id, role: rows[0].role });
return { access, refresh };
});


fastify.post('/api/admin/token/refresh', async (req, reply) => {
try{
const token = (req.headers['authorization'] || '').replace('Bearer ', '') || '';
const payload = fastify.jwt.verify(token) as any;
if(payload?.typ !== 'refresh') throw new Error('not refresh');
const access = signAccessToken(fastify, { sub: payload.sub, role: payload.role });
return { access };
}catch{
return reply.code(401).send({ error: 'Invalid refresh token' });
}
});
}