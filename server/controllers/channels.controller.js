const { isValidObjectId } = require('../services/jsondb');
const { Conversation } = require('../models');
const { badRequest, forbidden, notFound } = require('../utils/AppError');
const { processUpload } = require('../services/media.service');
const { removeMedia } = require('../services/storage');
const { conversationView, broadcastConversation, POPULATE } = require('../services/conversation.service');
const { serializeConversation } = require('../services/serialize');
const realtime = require('../services/realtime');

/** Channels are one-way broadcast conversations: everyone follows, only the owner posts. */

async function loadChannel(id) {
  if (!isValidObjectId(id)) throw notFound('Channel not found');
  const conv = await Conversation.findOne({ _id: id, type: 'channel' });
  if (!conv) throw notFound('Channel not found');
  return conv;
}

async function create(req, res) {
  const { name, description } = req.body;
  const image = req.file ? await processUpload(req.file, { purpose: 'group' }) : undefined;
  const conv = await Conversation.create({
    type: 'channel',
    name,
    description: description || '',
    image,
    participants: [req.user._id],
    admins: [req.user._id],
    createdBy: req.user._id,
    settings: { onlyAdminsCanSend: true, onlyAdminsCanEdit: true },
    memberSettings: [{ user: req.user._id }],
  });
  realtime.joinConversation([req.user._id], conv._id);
  await broadcastConversation(conv._id);
  res.status(201).json({ conversation: await conversationView(conv._id, req.user._id) });
}

/** Public channel directory: every channel with a follow state for the viewer. */
async function discover(req, res) {
  const convs = await Conversation.find({ type: 'channel' }).populate(POPULATE).sort({ lastMessageAt: -1 }).limit(50);
  const channels = convs.map((c) => ({
    ...serializeConversation(c, req.user._id, { unreadCount: 0 }),
    following: c.isMember(req.user._id),
  }));
  res.json({ channels });
}

async function follow(req, res) {
  const conv = await loadChannel(req.params.id);
  if (!conv.isMember(req.user._id)) {
    if (!conv.participants.some((p) => String(p._id || p) === String(req.user._id))) conv.participants.push(String(req.user._id));
    conv.memberSettings.push({ user: String(req.user._id), joinedAt: new Date().toISOString() });
    await conv.save();
    realtime.joinConversation([req.user._id], conv._id);
    await broadcastConversation(conv._id);
  }
  res.json({ conversation: await conversationView(conv._id, req.user._id) });
}

async function unfollow(req, res) {
  const conv = await loadChannel(req.params.id);
  if (String(conv.createdBy) === String(req.user._id)) throw badRequest('The owner can delete the channel instead of unfollowing');
  conv.participants = conv.participants.filter((p) => String(p._id || p) !== String(req.user._id));
  conv.memberSettings = conv.memberSettings.filter((m) => String(m.user && m.user._id ? m.user._id : m.user) !== String(req.user._id));
  await conv.save();
  await broadcastConversation(conv._id);
  res.json({ ok: true });
}

async function update(req, res) {
  const conv = await loadChannel(req.params.id);
  if (!conv.isAdmin(req.user._id)) throw forbidden('Only the channel owner can edit it');
  const { name, description } = req.body;
  let oldImage = null;
  if (req.file) {
    oldImage = conv.image ? structuredClone(conv.image) : null;
    conv.image = await processUpload(req.file, { purpose: 'group' });
  }
  if (name !== undefined) conv.name = name;
  if (description !== undefined) conv.description = description;
  await conv.save();
  await removeMedia(oldImage);
  await broadcastConversation(conv._id);
  res.json({ conversation: await conversationView(conv._id, req.user._id) });
}

async function remove(req, res) {
  const conv = await loadChannel(req.params.id);
  if (!conv.isAdmin(req.user._id)) throw forbidden('Only the channel owner can delete it');
  await broadcastConversation(conv._id);
  const image = conv.image ? structuredClone(conv.image) : null;
  await Conversation.deleteOne({ _id: conv._id });
  await removeMedia(image);
  res.json({ ok: true });
}

module.exports = { create, discover, follow, unfollow, update, remove };
