const { model } = require('../services/jsondb');

const now = () => new Date().toISOString();

/** Per-member settings – every user manages pin/archive/mute/clear independently. */
function defaultMemberSettings() {
  return [];
}

module.exports = model('Conversation', 'conversations', {
  refs: { participants: 'users', admins: 'users', lastMessage: 'messages' },
  defaults: () => ({
    type: 'private',
    participants: [],
    privateKey: undefined,
    name: undefined,
    description: '',
    image: undefined,
    admins: [],
    createdBy: undefined,
    settings: { onlyAdminsCanSend: false, onlyAdminsCanEdit: true },
    lastMessage: null,
    lastMessageAt: now(),
    memberSettings: defaultMemberSettings(),
  }),
  methods: {
    isMember: (doc, userId) => (doc.participants || []).some((p) => String(p && p._id ? p._id : p) === String(userId)),
    isAdmin: (doc, userId) => (doc.admins || []).some((a) => String(a && a._id ? a._id : a) === String(userId)),
    settingsFor: (doc, userId) => {
      let s = (doc.memberSettings || []).find((m) => String(m && m.user && m.user._id ? m.user._id : m.user) === String(userId));
      if (!s) {
        doc.memberSettings.push({ user: String(userId), joinedAt: doc.createdAt || now(), pinnedAt: null, archived: false, mutedUntil: null, clearedAt: null, hidden: false });
        s = doc.memberSettings[doc.memberSettings.length - 1];
      }
      return s;
    },
  },
});
