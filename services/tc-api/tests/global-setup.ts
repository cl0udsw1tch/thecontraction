// tests/global-setup.ts
import { execSync } from 'child_process';
import { Client } from 'pg';
const POSTGRES_DB = process.env.POSTGRES_DB
const POSTGRES_URL = `postgresql://${process.env.POSTGRES_USER}:${process.env.POSTGRES_PASSWORD}@postgres:${process.env.POSTGRES_PORT}`

export default async function setup() {
    const client = new Client({
        connectionString: `${POSTGRES_URL}/postgres`,
    });
    await client.connect();
    const exists = await client.query(`SELECT 1 FROM pg_database WHERE datname = '${POSTGRES_DB}'`);
    if (exists.rowCount === 0) {
        await client.query(`CREATE DATABASE ${POSTGRES_DB}`);
        console.log("CREATING TEST DB")
    } else {
        console.log("TEST DB EXISTS")
    }
    await client.end();
    execSync('npx prisma migrate deploy', {
        env: { ...process.env, DATABASE_URL: `${POSTGRES_URL}/${POSTGRES_DB}` },
        stdio: 'inherit',
    });
}
