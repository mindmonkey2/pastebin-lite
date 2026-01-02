// pages/api/pastes/[id].js
import { createClient } from 'redis';
import { getCurrentTime, isExpired } from '../../../lib/time';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { id } = req.query;
    const currentTime = getCurrentTime(req);
    const client = createClient({ url: process.env.REDIS_URL });

    try {
        await client.connect();

        const pasteData = await client.get(`paste:${id}`);

        if (!pasteData) {
            await client.disconnect();
            return res.status(404).json({ error: 'Paste not found' });
        }

        const paste = JSON.parse(pasteData);

        // Check time-based expiry
        if (isExpired(paste.expiresAt, currentTime)) {
            await client.del(`paste:${id}`);
            await client.disconnect();
            return res.status(404).json({ error: 'Paste expired' });
        }

        // Check view-based expiry
        if (paste.maxViews !== null && paste.viewCount >= paste.maxViews) {
            await client.del(`paste:${id}`);
            await client.disconnect();
            return res.status(404).json({ error: 'Paste expired' });
        }

        // Increment view count
        paste.viewCount += 1;

        // If this was the last view, delete the paste
        if (paste.maxViews !== null && paste.viewCount >= paste.maxViews) {
            await client.del(`paste:${id}`);
        } else {
            await client.set(`paste:${id}`, JSON.stringify(paste));
        }

        await client.disconnect();

        // Calculate remaining views
        const remainingViews = paste.maxViews !== null
        ? Math.max(0, paste.maxViews - paste.viewCount)
        : null;

        // Format expires_at
        const expiresAtISO = paste.expiresAt ? new Date(paste.expiresAt).toISOString() : null;

        return res.status(200).json({
            content: paste.content,
            remaining_views: remainingViews,
            expires_at: expiresAtISO
        });
    } catch (error) {
        try { await client.disconnect(); } catch {}
        return res.status(404).json({ error: 'Error retrieving paste' });
    }
}
