import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { connectDB, disconnectDB } from '../config/db.js';
import { createApp } from '../app.js';
import User from '../models/User.js';
import Favorite from '../models/Favorite.js';
import SearchHistory from '../models/SearchHistory.js';
import WeatherCache from '../models/WeatherCache.js';
import { startMockOwmServer } from './mockOwm.js';

let app;
let mockOwm;
let userAToken;
let userBToken;
let savedFavoriteId;

describe('SkyCast REST API Test Suite', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.USE_IN_MEMORY_DB = 'true';
    process.env.JWT_SECRET = 'test_jwt_secret_key';
    process.env.WEATHER_PROVIDER_MODE = 'demo';

    await connectDB();
    await Promise.all([
      User.syncIndexes(),
      Favorite.syncIndexes(),
      SearchHistory.syncIndexes(),
      WeatherCache.syncIndexes(),
    ]);

    mockOwm = await startMockOwmServer();
    app = createApp();
  });

  after(async () => {
    await Promise.all([
      User.deleteMany({}),
      Favorite.deleteMany({}),
      SearchHistory.deleteMany({}),
      WeatherCache.deleteMany({}),
    ]);
    await mockOwm.close();
    await disconnectDB();
  });

  // 1-10: Authentication & Health
  it('1. Health check returns 200 and service status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('2. Valid registration creates user and returns 201 + JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Raghav Bajpai',
      email: 'Raghav@Example.com',
      password: 'password123',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'raghav@example.com');
    assert.equal(res.body.user.units, 'metric');
    assert.equal(res.body.user.password, undefined);
    userAToken = res.body.token;
  });

  it('3. Duplicate email registration returns 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Another User',
      email: 'raghav@example.com',
      password: 'password123',
    });
    assert.equal(res.status, 409);
    assert.equal(res.body.message, 'Email already registered.');
  });

  it('4. Missing registration fields returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'incomplete@example.com',
    });
    assert.equal(res.status, 400);
  });

  it('5. Short password returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Short Pass',
      email: 'short@example.com',
      password: '123',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Password must contain at least six characters.');
  });

  it('6. Successful login returns 200 and JWT token', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'raghav@example.com',
      password: 'password123',
    });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    userAToken = res.body.token;
  });

  it('7. Wrong password returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'raghav@example.com',
      password: 'wrongpassword',
    });
    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Invalid email or password.');
  });

  it('8. Authenticated profile returns current user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, 'raghav@example.com');
  });

  it('9. Missing token returns 401', async () => {
    const res = await request(app).get('/api/auth/me');
    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Authentication required.');
  });

  it('10. Invalid token returns 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(res.status, 401);
  });

  // 11-18: Weather & Caching
  it('11. Search weather by city returns normalized current + 5-day forecast', async () => {
    const res = await request(app)
      .get('/api/weather?city=Kanpur')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.weather.location.city, 'Kanpur');
    assert.equal(res.body.weather.forecast.length, 5);
    assert.equal(res.body.weather.cache.cached, false);
  });

  it('12. Repeat search returns cache hit (cached: true)', async () => {
    const res = await request(app)
      .get('/api/weather?city=Kanpur')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.weather.cache.cached, true);
  });

  it('13. Unknown city returns 404', async () => {
    const res = await request(app)
      .get('/api/weather?city=UnknownCityXYZ')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 404);
  });

  it('14. Search by coordinates returns nearest weather', async () => {
    const res = await request(app)
      .get('/api/weather?lat=26.4499&lon=80.3319')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.weather.location.city, 'Kanpur');
  });

  it('15. Missing location parameters returns 400', async () => {
    const res = await request(app)
      .get('/api/weather')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 400);
  });

  it('16. Fahrenheit conversion returns imperial units', async () => {
    const res = await request(app)
      .get('/api/weather?city=Kanpur&units=imperial')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.weather.units, 'imperial');
    assert.ok(res.body.weather.current.temp > 60);
  });

  it('17. Invalid temperature units returns 400', async () => {
    const res = await request(app)
      .get('/api/weather?city=Kanpur&units=kelvin')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 400);
  });

  it('18. External provider outage in live mode returns 502', async () => {
    process.env.WEATHER_PROVIDER_MODE = 'live';
    process.env.OPENWEATHER_API_KEY = 'mock_key';
    process.env.OWM_BASE_URL = mockOwm.baseUrl;
    mockOwm.setOutage(true);

    const res = await request(app)
      .get('/api/weather?city=Lucknow')
      .set('Authorization', `Bearer ${userAToken}`);

    mockOwm.setOutage(false);
    process.env.WEATHER_PROVIDER_MODE = 'demo';
    delete process.env.OWM_BASE_URL;

    assert.equal(res.status, 502);
    assert.equal(res.body.message, 'Weather service is unavailable right now.');
  });

  it('18b. Live mode with mock OWM normalizes response and respects expired cache', async () => {
    // Insert expired cache entry (>600s old)
    await WeatherCache.create({
      key: 'live:city:delhi:metric',
      data: { stale: true },
      createdAt: new Date(Date.now() - 605 * 1000),
    });

    process.env.WEATHER_PROVIDER_MODE = 'live';
    process.env.OPENWEATHER_API_KEY = 'mock_key';
    process.env.OWM_BASE_URL = mockOwm.baseUrl;

    const res = await request(app)
      .get('/api/weather?city=Delhi')
      .set('Authorization', `Bearer ${userAToken}`);

    process.env.WEATHER_PROVIDER_MODE = 'demo';
    delete process.env.OWM_BASE_URL;

    assert.equal(res.status, 200);
    assert.equal(res.body.weather.isDemo, false);
    assert.equal(res.body.weather.cache.cached, false);
    assert.equal(res.body.weather.forecast.length, 5);
  });

  // 19-23: Favourites & User Isolation
  it('19. Add favourite city returns 201', async () => {
    const res = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ city: 'Kanpur', country: 'IN', lat: 26.4499, lon: 80.3319 });
    assert.equal(res.status, 201);
    savedFavoriteId = res.body.favorite._id;
  });

  it('20. Duplicate favourite returns 409', async () => {
    const res = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ city: 'Kanpur', country: 'IN', lat: 26.4499, lon: 80.3319 });
    assert.equal(res.status, 409);
    assert.equal(res.body.message, 'Favourite city already exists.');
  });

  it('21. List favourites returns saved cities', async () => {
    const res = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.favorites.length, 1);
    assert.equal(res.body.favorites[0].city, 'Kanpur');
  });

  it('22. User data isolation prevents User B from seeing or deleting User A favourites', async () => {
    const regB = await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'password123',
    });
    userBToken = regB.body.token;

    const listB = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(listB.status, 200);
    assert.equal(listB.body.favorites.length, 0);

    const delAttempt = await request(app)
      .delete(`/api/favorites/${savedFavoriteId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(delAttempt.status, 404);
  });

  it('23. Delete favourite removes city for owner', async () => {
    const res = await request(app)
      .delete(`/api/favorites/${savedFavoriteId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
  });

  // 24-26: History, Preferences & Invalid Routes
  it('24. List recent searches returns user history capped at 10', async () => {
    for (let i = 0; i < 8; i += 1) {
      await request(app)
        .get('/api/weather?city=Mumbai')
        .set('Authorization', `Bearer ${userAToken}`);
    }
    const res = await request(app)
      .get('/api/history')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.history.length > 0 && res.body.history.length <= 10);
  });

  it('25. Clear search history empties user history', async () => {
    const delRes = await request(app)
      .delete('/api/history')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(delRes.status, 200);

    const getRes = await request(app)
      .get('/api/history')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.history.length, 0);
  });

  it('26. Update temperature preference persists imperial units', async () => {
    const res = await request(app)
      .patch('/api/auth/units')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ units: 'imperial' });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.units, 'imperial');
  });

  it('27. Invalid route returns 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
  });
});
