import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import bcrypt from 'bcryptjs';
import { query } from './db.js';


export async function ensureAdminSeed(){
const email = process.env.ADMIN_SEED_EMAIL;
const pass = process.env.ADMIN_SEED_PASSWORD;
if(!email || !pass) return;
const existing = await query<{ id:number }>('SELECT id FROM admins WHERE email=$1', [email]);
if(existing.rows.length === 0){
const hash = await bcrypt.hash(pass, 10);
await query('INSERT INTO admins(email, pass_hash, role) VALUES($1,$2,$3)', [email, hash, 'admin']);
console.log(`[seed] Admin utworzony: ${email}`);
}
}


export async function verifyAdminJWT(request: FastifyRequest, reply: FastifyReply){
try{
await request.jwtVerify();
}catch(err){
return reply.code(401).send({ error: 'Unauthorized' });
}
}


export function signAccessToken(fastify: FastifyInstance, payload: object){
return fastify.jwt.sign({ ...payload, typ: 'access' }, { expiresIn: '15m' });
}


export function signRefreshToken(fastify: FastifyInstance, payload: object){
return fastify.jwt.sign({ ...payload, typ: 'refresh' }, { expiresIn: '7d' });
}