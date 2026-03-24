#!/usr/bin/env node
import readline from 'readline';
import { getLocation, getTemperature, getForecast, queryType, feelText } from './weather.js';

async function handleQuery(query) {
  const type = queryType(query);
  if (!type) {
    console.log("I can answer:\n  • \"what is today's temperature?\"\n  • \"what is tomorrow's temperature?\"\n  • \"what is the temperature for next 7 days?\"");
    return;
  }

  process.stdout.write('Detecting your location... ');
  const { city, lat, lon } = await getLocation();
  console.log(`found ${city}.`);

  if (type === 'today') {
    process.stdout.write('Fetching current temperature... ');
    const { tempC, tempF, asOf } = await getTemperature(lat, lon);
    console.log('done.\n');
    console.log(`It's currently ${tempF}°F (${tempC}°C) in ${city}. ${feelText(tempC)}`);
    console.log(`(Reading from: ${asOf})`);

  } else if (type === 'tomorrow') {
    process.stdout.write('Fetching tomorrow\'s forecast... ');
    const forecast = await getForecast(lat, lon, 2);
    console.log('done.\n');
    const { label, maxC, minC, maxF, minF } = forecast[1];
    console.log(`${label} in ${city}: High ${maxF}°F (${maxC}°C) / Low ${minF}°F (${minC}°C). ${feelText(maxC)}`);

  } else if (type === 'week') {
    process.stdout.write('Fetching 7-day forecast... ');
    const forecast = await getForecast(lat, lon, 8);
    console.log('done.\n');
    console.log(`7-day forecast for ${city}:\n`);
    const col = 22;
    forecast.slice(1, 8).forEach(({ label, maxF, minF, maxC, minC }) => {
      const padding = ' '.repeat(Math.max(1, col - label.length));
      console.log(`  ${label}${padding}High ${maxF}°F (${maxC}°C)  /  Low ${minF}°F (${minC}°C)`);
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

console.log('Weather CLI — ask me about the temperature!');
console.log("Try: \"what is today's temperature\", \"what is tomorrow's temperature\", \"next 7 days\"");
console.log('Press Ctrl+C to quit.\n');

rl.setPrompt('> ');
rl.prompt();

let pending = 0;
let closing = false;

rl.on('line', async (line) => {
  const query = line.trim();
  if (query) {
    pending++;
    try {
      await handleQuery(query);
    } catch (err) {
      console.error('Error:', err.message);
      if (process.env.DEBUG) console.error(err);
    }
    console.log('');
    pending--;
    if (closing && pending === 0) {
      console.log('\nGoodbye!');
      process.exit(0);
    }
  }
  if (!closing) rl.prompt();
});

rl.on('close', () => {
  if (pending === 0) {
    console.log('\nGoodbye!');
    process.exit(0);
  }
  closing = true;
});
