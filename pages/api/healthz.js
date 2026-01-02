// pages/api/healthz.js
import { createClient } from 'redis';

export default async function handler(req, res) {
    let client;
    try {
        client = createClient({ url: process.env.REDIS_URL });
        await client.connect();
        await client.ping();
        await client.disconnect();
        return res.status(200).json({ ok: true });
    } catch (error) {
        if (client) {
            try { await client.disconnect(); } catch {}
        }
        return res.status(200).json({ ok: false, error: error.message });
    }
}
