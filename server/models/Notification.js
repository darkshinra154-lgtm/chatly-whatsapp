const { model } = require('../services/jsondb');

module.exports = model('Notification', 'notifications', {
  refs: { recipient: 'users', sender: 'users', conversation: 'conversations', message: 'messages', call: 'calls' },
  defaults: () => ({
    recipient: undefined,
    sender: undefined,
    type: 'message',
    conversation: undefined,
    message: undefined,
    call: undefined,
    text: '',
    count: 1,
    isRead: false,
  }),
});
