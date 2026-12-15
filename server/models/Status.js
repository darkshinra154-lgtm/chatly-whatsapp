const { model } = require('../services/jsondb');

module.exports = model('Status', 'statuses', {
  refs: { user: 'users', 'viewers.user': 'users' },
  defaults: () => ({
    user: undefined,
    type: 'text',
    text: '',
    backgroundColor: '#075E54',
    media: undefined,
    caption: '',
    viewers: [],
    privacy: 'contacts',
    expiresAt: undefined,
  }),
});
