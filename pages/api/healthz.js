// pages/api/healthz.js
import { kv } from '@vercel/kv';

export default async function handler(req, res) {
    try {
        // Check if KV is accessible
        await kv.ping();
        return res.status(200).json({ ok: true });
    } catch (error) {
        return res.status(200).json({ ok: false, error: error.message });
    }
}
