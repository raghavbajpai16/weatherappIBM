import http from 'node:http';

/**
 * Deterministic local OpenWeatherMap-compatible mock HTTP server for automated testing.
 * Supports /data/2.5/weather and /data/2.5/forecast plus simulated outage mode.
 */
export function startMockOwmServer() {
  let forceOutage = false;

  const sampleCurrent = {
    coord: { lon: 80.3319, lat: 26.4499 },
    weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
    main: {
      temp: 28.4,
      feels_like: 29.1,
      temp_min: 25.0,
      temp_max: 30.2,
      pressure: 1014,
      humidity: 42,
    },
    visibility: 10000,
    wind: { speed: 3.6 },
    dt: Math.floor(Date.now() / 1000),
    sys: {
      country: 'IN',
      sunrise: Math.floor(Date.now() / 1000) - 18000,
      sunset: Math.floor(Date.now() / 1000) + 18000,
    },
    timezone: 19800,
    name: 'Kanpur',
  };

  function buildForecastList(units) {
    const base = units === 'imperial' ? 82 : 28;
    const list = [];
    const nowSec = Math.floor(Date.now() / 1000);
    for (let day = 1; day <= 5; day += 1) {
      for (const hourOffset of [6, 12, 18]) {
        const dt = nowSec + day * 86400 + hourOffset * 3600;
        list.push({
          dt,
          main: {
            temp_min: base - 4 + day,
            temp_max: base + 3 + day,
          },
          weather: [
            {
              main: day % 2 === 0 ? 'Clouds' : 'Clear',
              description: day % 2 === 0 ? 'scattered clouds' : 'clear sky',
              icon: day % 2 === 0 ? '03d' : '01d',
            },
          ],
          pop: day === 2 ? 0.45 : 0.1,
        });
      }
    }
    return list;
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    res.setHeader('Content-Type', 'application/json');

    if (forceOutage) {
      res.statusCode = 503;
      res.end(JSON.stringify({ cod: 503, message: 'Service temporarily unavailable' }));
      return;
    }

    const q = url.searchParams.get('q');
    const units = url.searchParams.get('units') || 'metric';

    if (q && q.toLowerCase() === 'unknowncityxyz') {
      res.statusCode = 404;
      res.end(JSON.stringify({ cod: '404', message: 'city not found' }));
      return;
    }

    if (url.pathname === '/data/2.5/weather') {
      const temp = units === 'imperial' ? 83.1 : 28.4;
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          ...sampleCurrent,
          name: q || 'Kanpur',
          main: { ...sampleCurrent.main, temp, feels_like: temp + 1 },
        })
      );
      return;
    }

    if (url.pathname === '/data/2.5/forecast') {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          city: {
            name: q || 'Kanpur',
            country: 'IN',
            coord: { lat: 26.4499, lon: 80.3319 },
            timezone: 19800,
          },
          list: buildForecastList(units),
        })
      );
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ message: 'Not found' }));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${address.port}/data/2.5`,
        setOutage(val) {
          forceOutage = Boolean(val);
        },
        close() {
          return new Promise((resClose) => server.close(resClose));
        },
      });
    });
  });
}
