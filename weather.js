const LOCAL_IP = /^(127\.|::1$|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/;

export async function getLocation(ip = '') {
  const isLocal = !ip || LOCAL_IP.test(ip);
  const url = isLocal ? 'http://ip-api.com/json/' : `http://ip-api.com/json/${ip}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to detect location');
  const data = await res.json();
  if (data.status !== 'success') throw new Error('Location lookup failed: ' + data.message);
  return { city: data.city, lat: data.lat, lon: data.lon };
}

export async function getTemperature(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weathercode` +
    `&temperature_unit=celsius` +
    `&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather API error: ${res.status} ${res.statusText}`);
  const data = await res.json();
  if (data.error) throw new Error(`Weather API: ${data.reason}`);
  const c = data.current.temperature_2m;
  return { tempC: c, tempF: toF(c), asOf: data.current.time };
}

// Returns daily forecast. startIndex 1 = tomorrow, 1..7 = next 7 days.
export async function getForecast(lat, lon, days = 8) {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&daily=temperature_2m_max,temperature_2m_min` +
    `&temperature_unit=celsius` +
    `&timezone=auto` +
    `&forecast_days=${days}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather API error: ${res.status} ${res.statusText}`);
  const data = await res.json();
  if (data.error) throw new Error(`Weather API: ${data.reason}`);

  return data.daily.time.map((date, i) => ({
    date,
    label: dayLabel(date, i),
    maxC: data.daily.temperature_2m_max[i],
    minC: data.daily.temperature_2m_min[i],
    maxF: toF(data.daily.temperature_2m_max[i]),
    minF: toF(data.daily.temperature_2m_min[i]),
  }));
}

// Returns 'today', 'tomorrow', 'week', or null
export function queryType(input) {
  const lower = input.toLowerCase();
  const isWeatherWord =
    lower.includes('temperature') || lower.includes('weather') ||
    lower.includes('temp') || lower.includes('hot') ||
    lower.includes('cold') || lower.includes('warm');

  if (!isWeatherWord) return null;
  if (lower.includes('tomorrow')) return 'tomorrow';
  if (
    lower.includes('7 day') || lower.includes('seven day') ||
    lower.includes('next week') || lower.includes('week') ||
    lower.includes('7-day')
  ) return 'week';
  return 'today';
}

export function feelText(tempC) {
  return tempC < 5 ? 'Bundle up!' : tempC < 15 ? 'Bring a jacket!' : tempC < 25 ? 'Nice weather!' : 'Stay cool!';
}

function toF(c) {
  return Math.round(c * 9 / 5 + 32);
}

function dayLabel(dateStr, index) {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}
