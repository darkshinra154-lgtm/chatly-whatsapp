const { model } = require('../services/jsondb');

const now = () => new Date().toISOString();

module.exports = model('Message', 'messages', {
  refs: { sender: 'users', replyTo: 'messages', forwardedFrom: 'messages', conversation: 'conversations', 'readBy.user': 'users', 'deliveredTo.user': 'users', 'reactions.user': 'users' },
  defaults: () => ({
    conversation: undefined,
    sender: undefined,
    type: 'text',
    text: '',
    media: undefined,
    replyTo: null,
    forwarded: false,
    forwardedFrom: null,
    reactions: [],
    editedAt: null,
    deletedFor: [],
    deletedForEveryone: false,
    deliveredTo: [],
    readBy: [],
    starredBy: [],
    call: undefined,
  }),
  methods: {
    stampReceipt: (doc, arr, userId) => {
      const list = doc[arr] || [];
      if (!list.some((r) => String(r.user && r.user._id ? r.user._id : r.user) === String(userId))) {
        list.push({ user: String(userId), at: now() });
        doc[arr] = list;
      }
      return doc;
    },
  },
});
