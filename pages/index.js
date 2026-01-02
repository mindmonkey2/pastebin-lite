// pages/index.js
import { useState } from 'react';

export default function Home() {
  const [content, setContent] = useState('');
  const [ttlSeconds, setTtlSeconds] = useState('');
  const [maxViews, setMaxViews] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const createPaste = async () => {
    setError(null);
    setResult(null);

    try {
      const body = {
        content
      };

      if (ttlSeconds) body.ttl_seconds = parseInt(ttlSeconds, 10);
      if (maxViews) body.max_views = parseInt(maxViews, 10);

      const response = await fetch('/api/pastes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to create paste');
        return;
      }

      setResult(data);
      setContent('');
      setTtlSeconds('');
      setMaxViews('');
    } catch (err) {
      setError('Network error');
    }
  };

  return (
    <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto', fontFamily: 'Arial' }}>
    <h1>Pastebin Lite</h1>
    <p>Share text quickly with optional expiration</p>

    <div style={{ marginTop: '20px' }}>
    <textarea
    value={content}
    onChange={(e) => setContent(e.target.value)}
    placeholder="Paste your content here..."
    style={{
      width: '100%',
      height: '200px',
      padding: '10px',
      fontSize: '14px',
      borderRadius: '5px',
      border: '1px solid #ccc'
    }}
    />
    </div>

    <div style={{ marginTop: '15px', display: 'flex', gap: '15px' }}>
    <div>
    <label>TTL (seconds):</label>
    <input
    type="number"
    value={ttlSeconds}
    onChange={(e) => setTtlSeconds(e.target.value)}
    placeholder="Optional"
    style={{ marginLeft: '10px', padding: '5px', width: '100px' }}
    />
    </div>
    <div>
    <label>Max views:</label>
    <input
    type="number"
    value={maxViews}
    onChange={(e) => setMaxViews(e.target.value)}
    placeholder="Optional"
    style={{ marginLeft: '10px', padding: '5px', width: '100px' }}
    />
    </div>
    </div>

    <button
    onClick={createPaste}
    style={{
      marginTop: '15px',
      padding: '10px 20px',
      backgroundColor: '#0070f3',
      color: 'white',
      border: 'none',
      borderRadius: '5px',
      cursor: 'pointer',
      fontSize: '16px'
    }}
    >
    Create Paste
    </button>

    {error && (
      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#fee', color: '#c00', borderRadius: '5px' }}>
      Error: {error}
      </div>
    )}

    {result && (
      <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#efe', borderRadius: '5px' }}>
      <p><strong>Paste created successfully!</strong></p>
      <p>Share this link: <a href={result.url} target="_blank" rel="noopener noreferrer">{result.url}</a></p>
      <button
      onClick={() => navigator.clipboard.writeText(result.url)}
      style={{ marginTop: '10px', padding: '5px 10px', cursor: 'pointer' }}
      >
      Copy Link
      </button>
      </div>
    )}
    </div>
  );
}
