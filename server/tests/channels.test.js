const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let A, B, sa, sb, channelId;

before(async () => {
  await h.startServer();
  [A, B] = await Promise.all([h.createUser({ name: 'Owner' }), h.createUser({ name: 'Reader' })]);
  [sa, sb] = await Promise.all([h.connectSocket(A.token), h.connectSocket(B.token)]);
  await h.wait(200);
  const res = await h.authed(A.token).post('/api/channels').send({ name: 'Chatly News', description: 'Product updates' });
  channelId = res.body.conversation.id;
  assert.equal(res.status, 201);
});

after(async () => {
  sa?.close();
  sb?.close();
  await h.stopServer();
});

test('owner creates a channel and it appears in discovery with follow state', async () => {
  const disc = await h.authed(B.token).get('/api/channels/discover');
  assert.equal(disc.status, 200);
  const ch = disc.body.channels.find((c) => c.id === channelId);
  assert.ok(ch, 'channel listed');
  assert.equal(ch.name, 'Chatly News');
  assert.equal(ch.following, false);
  assert.equal(ch.followersCount, 1);

  const mine = await h.authed(A.token).get('/api/conversations');
  assert.ok(mine.body.conversations.some((c) => c.id === channelId && c.type === 'channel'));
});

test('followers receive channel posts in real time, but cannot post', async () => {
  const follow = await h.authed(B.token).post(`/api/channels/${channelId}/follow`);
  assert.equal(follow.status, 200);
  assert.equal(follow.body.conversation.followersCount, 2);

  const incoming = h.once(sb, 'message:new');
  const ack = await h.emit(sa, 'message:send', { conversationId: channelId, text: 'Welcome to the channel 📣' });
  assert.equal(ack.ok, true);
  const msg = await incoming;
  assert.equal(msg.text, 'Welcome to the channel 📣');

  const denied = await h.emit(sb, 'message:send', { conversationId: channelId, text: 'let me post' });
  assert.equal(denied.ok, false);
  assert.match(denied.error, /channel owner/);
});

test('followers can leave and the owner can edit and delete the channel', async () => {
  const leave = await h.authed(B.token).delete(`/api/channels/${channelId}/follow`);
  assert.equal(leave.status, 200);

  const edit = await h.authed(B.token).put(`/api/channels/${channelId}`).send({ name: 'Hacked' });
  assert.equal(edit.status, 403);

  const rename = await h.authed(A.token).put(`/api/channels/${channelId}`).send({ name: 'Chatly Blog' });
  assert.equal(rename.status, 200);
  assert.equal(rename.body.conversation.name, 'Chatly Blog');

  const del = await h.authed(A.token).delete(`/api/channels/${channelId}`);
  assert.equal(del.status, 200);
  const disc = await h.authed(B.token).get('/api/channels/discover');
  assert.equal(disc.body.channels.some((c) => c.id === channelId), false);
});
