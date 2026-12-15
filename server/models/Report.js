const { model } = require('../services/jsondb');

/** Abuse reports filed by users against other users. Reviewed by an admin, never shown to the reported user. */
module.exports = model('Report', 'reports', {
  refs: { reporter: 'users', target: 'users', messageId: 'messages' },
  defaults: () => ({
    reporter: undefined,
    target: undefined,
    messageId: undefined,
    reason: 'other',
    details: '',
  }),
});
