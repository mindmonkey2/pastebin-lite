// pages/api/pastes/index.js
import { createClient } from 'redis';
import { nanoid } from 'nanoid';
import { getCurrentTime } from '../../../lib/time';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { content, ttl_seconds, max_views } = req.body;

    // Validation
    if (!content || typeof content !== 'string' || content.trim() === '') {
        return res.status(400).json({ error: 'content is required and must be a non-empty string' });
    }

    if (ttl_seconds !== undefined && (!Number.isInteger(ttl_seconds) || ttl_seconds < 1)) {
        return res.status(400).json({ error: 'ttl_seconds must be an integer >= 1' });
    }

    if (max_views !== undefined && (!Number.isInteger(max_views) || max_views < 1)) {
        return res.status(400).json({ error: 'max_views must be an integer >= 1' });
    }

    const client = createClient({ url: process.env.REDIS_URL });

    try {
        await client.connect();

        const id = nanoid(10);
        const currentTime = getCurrentTime(req);
        const expiresAt = ttl_seconds ? currentTime + (ttl_seconds * 1000) : null;

        const paste = {
            content,
            expiresAt,
            maxViews: max_views || null,
            viewCount: 0,
            createdAt: currentTime
        };

        await client.set(`paste:${id}`, JSON.stringify(paste));

        if (ttl_seconds) {
            await client.expire(`paste:${id}`, ttl_seconds);
        }

        await client.disconnect();

        const baseUrl = `https://${req.headers.host}` || 'http://localhost:3000';

        return res.status(200).json({
            id,
            url: `${baseUrl}/p/${id}`
        });
    } catch (error) {
        try { await client.disconnect(); } catch {}
        return res.status(500).json({ error: 'Internal server error' });
    }
}
