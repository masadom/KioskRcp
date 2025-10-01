import Fastify from 'fastify';
import fastifyJwt from '@fastify/jwt';
import fastifyCors from '@fastify/cors';
import { runMigrations } from './db.js';
import { ensureAdminSeed } from './auth.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import kioskRoutes from './routes/kiosk.js';


const PORT = Number(process.env.PORT ?? 8080);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';


async function main(){
const app = Fastify({ logger: true });
await app.register(fastifyCors, { origin: true, credentials: false });
await app.register(fastifyJwt, { secret: JWT_SECRET });


app.get('/health', async () => ({ ok: true }));


// DB init + seed admina
await runMigrations();
await ensureAdminSeed();


// routes
await app.register(authRoutes);
await app.register(adminRoutes);
await app.register(kioskRoutes);


await app.listen({ host: '0.0.0.0', port: PORT });
}


main().catch((err) => {
console.error(err);
process.exit(1);
});