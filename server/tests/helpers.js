/**
 * Test harness: starts the JSON file database in a temp folder, the Express app and Socket.IO.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-test-secret-test-secret-1234';

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const sharp = require('sharp');
const { connectDB } = require('../config/db');
const { dropDatabase, disconnectDB } = require('../services/jsondb');
const { createApp } = require('../app');
const { initSocket } = require('../sockets');

let server;
let baseUrl;
let counter = 0;

async function startServer() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chatly-test-'));
  await connectDB(dataDir);
  const app = createApp();
  server = http.createServer(app);
  initSocket(server);
  await new Promise((r) => server.listen(0, r));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  return { app, baseUrl };
}

async function stopServer() {
  const { getIO } = require('../services/realtime');
  getIO()?.close();
  await new Promise((r) => server.close(r));
  await dropDatabase();
  await disconnectDB();
}

const api = () => request(baseUrl);

/** Registers a fresh user and returns { user, token, agent } */
async function createUser(overrides = {}) {
  counter += 1;
  const n = `${Date.now() % 100000}${counter}`;
  const body = {
    name: overrides.name || `User ${counter}`,
    email: overrides.email || `user${n}@test.com`,
    phone: overrides.phone || `+92300${String(1000000 + counter * 7919).slice(-7)}`,
    password: 'Password123',
    confirmPassword: 'Password123',
  };
  const res = await api().post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { user: res.body.user, token: res.body.token, password: body.password, email: body.email, phone: body.phone };
}

const authed = (token) => ({
  get: (url) => api().get(url).set('Authorization', `Bearer ${token}`),
  post: (url) => api().post(url).set('Authorization', `Bearer ${token}`),
  put: (url) => api().put(url).set('Authorization', `Bearer ${token}`),
  delete: (url) => api().delete(url).set('Authorization', `Bearer ${token}`),
});

function connectSocket(token) {
  return new Promise((resolve, reject) => {
    const s = ioClient(baseUrl, { auth: { token }, transports: ['websocket'], forceNew: true, reconnection: false });
    s.once('ready', () => resolve(s));
    s.once('connect_error', reject);
  });
}

const emit = (socket, event, payload) => new Promise((resolve) => socket.emit(event, payload, resolve));
const once = (socket, event, ms = 3000) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout waiting for ${event}`)), ms);
    socket.once(event, (data) => {
      clearTimeout(t);
      resolve(data);
    });
  });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const pngBuffer = () => sharp({ create: { width: 64, height: 64, channels: 3, background: '#25D366' } }).png().toBuffer();

module.exports = { url: () => baseUrl, startServer, stopServer, api, createUser, authed, connectSocket, emit, once, wait, pngBuffer };
