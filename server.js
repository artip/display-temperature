import http from 'http';
import { getLocation, getTemperature, getForecast, queryType, feelText } from './weather.js';

const PORT = process.env.PORT || 8080;

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Weather</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%);
      padding: 2rem 1rem;
    }
    .card {
      background: white;
      border-radius: 16px;
      padding: 2.5rem 2rem;
      width: 100%;
      max-width: 600px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.10);
      text-align: center;
    }
    h1 { font-size: 1.6rem; color: #0369a1; margin-bottom: 0.4rem; }
    p.hint { color: #64748b; font-size: 0.85rem; margin-bottom: 1.5rem; line-height: 1.5; }
    .input-row { display: flex; gap: 0.5rem; }
    input[type="text"] {
      flex: 1;
      padding: 0.65rem 1rem;
      border: 1.5px solid #bae6fd;
      border-radius: 8px;
      font-size: 1rem;
      outline: none;
      transition: border-color 0.2s;
    }
    input[type="text"]:focus { border-color: #0284c7; }
    button {
      padding: 0.65rem 1.2rem;
      background: #0284c7;
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      cursor: pointer;
      transition: background 0.2s;
    }
    button:hover { background: #0369a1; }
    button:disabled { background: #94a3b8; cursor: not-allowed; }
    #result { margin-top: 1.5rem; color: #0f172a; line-height: 1.6; }

    /* Today / Tomorrow */
    .big-temp { font-size: 2.4rem; font-weight: 700; color: #0284c7; }
    .city { font-size: 1rem; color: #334155; margin: 0.2rem 0; }
    .feel { color: #475569; font-size: 0.95rem; }
    .asof { font-size: 0.75rem; color: #94a3b8; margin-top: 0.4rem; }

    /* 7-day forecast */
    .forecast-grid {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-top: 0.5rem;
      text-align: left;
    }
    .forecast-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.55rem 0.75rem;
      border-radius: 8px;
      background: #f0f9ff;
    }
    .forecast-row:first-child { background: #e0f2fe; font-weight: 600; }
    .day-label { flex: 1; font-size: 0.95rem; color: #0f172a; }
    .temps { font-size: 0.95rem; color: #334155; white-space: nowrap; }
    .temps .hi { color: #dc2626; font-weight: 600; }
    .temps .lo { color: #2563eb; }

    .error { color: #dc2626; font-size: 0.95rem; }
    .spinner {
      display: inline-block;
      width: 1.2rem; height: 1.2rem;
      border: 2.5px solid #bae6fd;
      border-top-color: #0284c7;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      vertical-align: middle;
      margin-right: 0.4rem;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="card">
    <h1>🌤 Weather</h1>
    <p class="hint">
      Try: "what is today's temperature?"<br>
      "what is tomorrow's temperature?"<br>
      "what is the temperature for next 7 days?"
    </p>
    <form id="form">
      <div class="input-row">
        <input id="q" type="text" placeholder="Ask about the temperature…" autocomplete="off" autofocus />
        <button id="btn" type="submit">Ask</button>
      </div>
    </form>
    <div id="result"></div>
  </div>

  <script>
    const form = document.getElementById('form');
    const input = document.getElementById('q');
    const btn = document.getElementById('btn');
    const result = document.getElementById('result');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;

      btn.disabled = true;
      result.innerHTML = '<span class="spinner"></span> Detecting location and fetching temperature…';

      try {
        const res = await fetch('/api/weather?q=' + encodeURIComponent(q));
        const data = await res.json();

        if (data.error) {
          result.innerHTML = '<span class="error">⚠ ' + data.error + '</span>';
          return;
        }

        if (data.type === 'today' || data.type === 'tomorrow') {
          result.innerHTML =
            '<div class="big-temp">' + data.maxF + '°F <span style="font-size:1.3rem;font-weight:400">(' + data.maxC + '°C)</span></div>' +
            (data.minF !== undefined
              ? '<div class="city">High / Low &nbsp;·&nbsp; ' + data.minF + '°F (' + data.minC + '°C)</div>'
              : '') +
            '<div class="city">in <strong>' + data.city + '</strong></div>' +
            '<div class="feel">' + data.feel + '</div>' +
            (data.asOf ? '<div class="asof">Reading from: ' + data.asOf + '</div>' : '');
        } else if (data.type === 'week') {
          const rows = data.forecast.map((d, i) =>
            '<div class="forecast-row">' +
              '<span class="day-label">' + d.label + '</span>' +
              '<span class="temps"><span class="hi">' + d.maxF + '°F</span> / <span class="lo">' + d.minF + '°F</span>' +
              ' &nbsp;<span style="color:#94a3b8;font-size:0.82rem">(' + d.maxC + '/' + d.minC + '°C)</span></span>' +
            '</div>'
          ).join('');
          result.innerHTML =
            '<div class="city" style="margin-bottom:0.75rem">7-day forecast for <strong>' + data.city + '</strong></div>' +
            '<div class="forecast-grid">' + rows + '</div>';
        }
      } catch {
        result.innerHTML = '<span class="error">⚠ Network error. Is the server running?</span>';
      } finally {
        btn.disabled = false;
      }
    });
  </script>
</body>
</html>`;

async function handleWeatherApi(req, res, clientIp) {
  const url = new URL(req.url, 'http://localhost');
  const query = url.searchParams.get('q') || '';
  const type = queryType(query);

  if (!type) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: "Try: \"what is today's temperature?\", \"what is tomorrow's temperature?\", or \"next 7 days\"" }));
    return;
  }

  try {
    const { city, lat, lon } = await getLocation(clientIp);

    if (type === 'today') {
      const { tempC, tempF, asOf } = await getTemperature(lat, lon);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ type, city, maxC: tempC, maxF: tempF, asOf, feel: feelText(tempC) }));

    } else if (type === 'tomorrow') {
      const forecast = await getForecast(lat, lon, 2);
      const { label, maxC, minC, maxF, minF } = forecast[1];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ type, city, label, maxC, minC, maxF, minF, feel: feelText(maxC) }));

    } else if (type === 'week') {
      const forecast = await getForecast(lat, lon, 8);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ type, city, forecast: forecast.slice(1, 8) }));
    }
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message }));
  }
}

const server = http.createServer(async (req, res) => {
  const clientIp =
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket.remoteAddress || '';

  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(HTML);
  } else if (req.url.startsWith('/api/weather')) {
    await handleWeatherApi(req, res, clientIp);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`Weather web app running at http://localhost:${PORT}`);
});
