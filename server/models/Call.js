const { model } = require('../services/jsondb');

const now = () => new Date().toISOString();

module.exports = model('Call', 'calls', {
  refs: { caller: 'users', receiver: 'users', conversation: 'conversations' },
  defaults: () => ({
    caller: undefined,
    receiver: undefined,
    conversation: undefined,
    type: 'voice',
    status: 'ringing',
    startedAt: now(),
    answeredAt: undefined,
    endedAt: undefined,
    duration: 0,
    endedReason: undefined,
  }),
});
