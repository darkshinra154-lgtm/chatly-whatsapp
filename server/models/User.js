const { model } = require('../services/jsondb');

const now = () => new Date().toISOString();
const visibility = () => 'everyone';

/** Users collection (users.json). Ids are 24-hex strings; refs resolve to the users collection. */
module.exports = model('User', 'users', {
  refs: { blocked: 'users' },
  defaults: () => ({
    name: '',
    username: '',
    email: '',
    phone: '',
    passwordHash: '',
    avatar: undefined,
    about: 'Hey there! I am using Chatly.',
    lastSeen: now(),
    isOnline: false,
    blocked: [],
    tokenVersion: 0,
    resetPasswordTokenHash: undefined,
    resetPasswordExpires: undefined,
    privacy: {
      lastSeen: visibility(),
      online: visibility(),
      profilePhoto: visibility(),
      about: visibility(),
      status: 'contacts',
      readReceipts: true,
    },
    notificationSettings: { messages: true, groups: true, calls: true, sound: true, showPreview: true, browser: true },
    preferences: { theme: 'system', wallpaper: 'default', enterToSend: true, fontSize: 'medium' },
  }),
});
