// pages/api/pastes/[id].js
import { kv } from '@vercel/kv';
import { getCurrentTime, isExpired } from '../../../lib/time';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { id } = req.query;
    const currentTime = getCurrentTime(req);

    // Fetch paste
    const pasteData = await kv.get(`paste:${id}`);

    if (!pasteData) {
        return res.status(404).json({ error: 'Paste not found' });
    }

    const paste = typeof pasteData === 'string' ? JSON.parse(pasteData) : pasteData;

    // Check time-based expiry
    if (isExpired(paste.expiresAt, currentTime)) {
        await kv.del(`paste:${id}`);
        return res.status(404).json({ error: 'Paste expired' });
    }

    // Check view-based expiry
    if (paste.maxViews !== null && paste.viewCount >= paste.maxViews) {
        await kv.del(`paste:${id}`);
        return res.status(404).json({ error: 'Paste expired (max views reached)' });
    }

    // Increment view count
    paste.viewCount += 1;

    // If this was the last view, delete the paste
    if (paste.maxViews !== null && paste.viewCount >= paste.maxViews) {
        await kv.del(`paste:${id}`);
    } else {
        await kv.set(`paste:${id}`, JSON.stringify(paste));
    }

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
}
