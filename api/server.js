/**
 * VCode Standalone HTTP REST API Server
 * Built with Node.js standard library and 'qrcode'
 * Run with: node api/server.js
 */

import http from 'http';
import QRCode from 'qrcode';

const PORT = process.env.PORT || 4000;

function generateSVG(text, frameStyle = 'stamp', size = 1024) {
  const qr = QRCode.create(text || 'https://example.com', {
    errorCorrectionLevel: 'H'
  });

  const moduleCount = qr.modules.size;
  const isStamp = frameStyle === 'stamp';
  const margin = isStamp ? 5 : 3;
  const totalCells = moduleCount + margin * 2;
  const cellSize = size / totalCells;

  const qrPixelX = margin * cellSize;
  const qrPixelY = margin * cellSize;

  let svg = `<?xml version="1.0" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <rect width="${size}" height="${size}" fill="#ffffff"/>`;

  // Finder patterns
  const drawFinder = (fx, fy) => {
    const fSize = 7 * cellSize;
    return `
      <rect x="${fx}" y="${fy}" width="${fSize}" height="${fSize}" fill="#000000"/>
      <rect x="${fx + cellSize}" y="${fy + cellSize}" width="${fSize - cellSize * 2}" height="${fSize - cellSize * 2}" fill="#ffffff"/>
      <rect x="${fx + cellSize * 2}" y="${fy + cellSize * 2}" width="${cellSize * 3}" height="${cellSize * 3}" fill="#000000"/>
    `;
  };

  svg += drawFinder(qrPixelX, qrPixelY);
  svg += drawFinder(qrPixelX + (moduleCount - 7) * cellSize, qrPixelY);
  svg += drawFinder(qrPixelX, qrPixelY + (moduleCount - 7) * cellSize);

  // Timing patterns
  for (let col = 8; col <= moduleCount - 9; col++) {
    const bit = qr.modules.get(6, col);
    const cx = qrPixelX + col * cellSize;
    const cy = qrPixelY + 6 * cellSize;
    svg += `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" fill="${bit ? '#000000' : '#ffffff'}"/>`;
  }
  for (let row = 8; row <= moduleCount - 9; row++) {
    const bit = qr.modules.get(row, 6);
    const cx = qrPixelX + 6 * cellSize;
    const cy = qrPixelY + row * cellSize;
    svg += `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" fill="${bit ? '#000000' : '#ffffff'}"/>`;
  }

  // Data modules (Square dots)
  const dotScale = 0.35;
  const dotSize = cellSize * dotScale;
  const halfDot = dotSize / 2;

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      // Skip finder areas
      if ((row < 8 && col < 8) || (row < 8 && col >= moduleCount - 8) || (row >= moduleCount - 8 && col < 8)) {
        continue;
      }
      if (row === 6 || col === 6) continue;

      const bit = qr.modules.get(row, col);
      const cx = qrPixelX + (col + 0.5) * cellSize;
      const cy = qrPixelY + (row + 0.5) * cellSize;
      const fill = bit ? '#000000' : '#ffffff';

      svg += `<rect x="${cx - halfDot}" y="${cy - halfDot}" width="${dotSize}" height="${dotSize}" fill="${fill}"/>`;
    }
  }

  // Stamp perforations
  if (isStamp) {
    const holeRadius = Math.max(12, Math.round(size * 0.018));
    const step = holeRadius * 2.5;
    const numHoles = Math.floor(size / step);
    const actualStep = size / numHoles;

    for (let i = 0; i <= numHoles; i++) {
      const p = i * actualStep;
      svg += `<circle cx="${p}" cy="0" r="${holeRadius}" fill="#000000"/>`;
      svg += `<circle cx="${p}" cy="${size}" r="${holeRadius}" fill="#000000"/>`;
      svg += `<circle cx="0" cy="${p}" r="${holeRadius}" fill="#000000"/>`;
      svg += `<circle cx="${size}" cy="${p}" r="${holeRadius}" fill="#000000"/>`;
    }
  }

  svg += `</svg>`;
  return svg;
}

const server = http.createServer(async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Endpoint: GET /api/v1/health
  if (req.url === '/api/v1/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'healthy', service: 'vcode-qr-engine', version: '2.0.0' }));
    return;
  }

  // Endpoint: POST /api/v1/generate
  if (req.url === '/api/v1/generate' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const text = payload.text || 'https://example.com';
        const frameStyle = payload.frameStyle || 'stamp';
        const resolution = payload.resolution || 1024;

        const svg = generateSVG(text, frameStyle, resolution);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          text,
          frameStyle,
          resolution,
          svgString: svg,
          timestamp: new Date().toISOString()
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Fallback
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint not found. Use POST /api/v1/generate' }));
});

server.listen(PORT, () => {
  console.log(`vcode QR API Engine listening on http://localhost:${PORT}`);
});
