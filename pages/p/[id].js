// pages/p/[id].js
import { createClient } from 'redis';
import { getCurrentTime, isExpired } from '../../lib/time';

export default function ViewPaste({ paste, error }) {
    if (error) {
        return (
            <div style={{ padding: '20px', fontFamily: 'Arial' }}>
            <h1>404 - Paste Not Found</h1>
            <p>{error}</p>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '800px', margin: '0 auto' }}>
        <h1>Paste Content</h1>
        <div style={{
            backgroundColor: '#f5f5f5',
            padding: '15px',
            borderRadius: '5px',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word'
        }}>
        {paste.content}
        </div>
        {paste.remainingViews !== null && (
            <p style={{ marginTop: '10px', color: '#666' }}>
            Remaining views: {paste.remainingViews}
            </p>
        )}
        </div>
    );
}

export async function getServerSideProps({ params, req, res }) {
    const { id } = params;
    const currentTime = getCurrentTime(req);
    const client = createClient({ url: process.env.REDIS_URL });

    try {
        await client.connect();

        const pasteData = await client.get(`paste:${id}`);

        if (!pasteData) {
            await client.disconnect();
            res.statusCode = 404;
            return { props: { error: 'Paste not found' } };
        }

        const paste = JSON.parse(pasteData);

        // Check time-based expiry
        if (isExpired(paste.expiresAt, currentTime)) {
            await client.del(`paste:${id}`);
            await client.disconnect();
            res.statusCode = 404;
            return { props: { error: 'Paste expired' } };
        }

        // Check view-based expiry (HTML view doesn't count as a view)
        if (paste.maxViews !== null && paste.viewCount >= paste.maxViews) {
            await client.del(`paste:${id}`);
            await client.disconnect();
            res.statusCode = 404;
            return { props: { error: 'Paste expired (max views reached)' } };
        }

        await client.disconnect();

        const remainingViews = paste.maxViews !== null
        ? Math.max(0, paste.maxViews - paste.viewCount)
        : null;

        return {
            props: {
                paste: {
                    content: paste.content,
                    remainingViews
                }
            }
        };
    } catch (error) {
        try { await client.disconnect(); } catch {}
        res.statusCode = 404;
        return { props: { error: 'Error retrieving paste' } };
    }
}
