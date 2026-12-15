/**
 * Global chat store: conversations, message pages, typing & presence.
 * All data comes from the API / Socket.IO – the store only caches what the server persisted.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { conversationApi, messageApi, uploadApi } from '../services/api';
import { emitAck } from '../services/socket';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import { t } from '../i18n';
import { useUI } from './UIContext';
import { MESSAGE_PAGE_SIZE } from '../config';
import { userApi } from '../services/api';

const StateCtx = createContext(null);
const ActionsCtx = createContext(null);

const initial = { conversations: {}, loaded: false, messages: {}, activeId: null, typing: {}, jump: null, infoOpen: false };

function patchMessages(state, convId, fn) {
  const page = state.messages[convId];
  if (!page) return state;
  return { ...state, messages: { ...state.messages, [convId]: { ...page, items: fn(page.items) } } };
}

function patchConv(state, id, patch) {
  const c = state.conversations[id];
  if (!c) return state;
  return { ...state, conversations: { ...state.conversations, [id]: { ...c, ...(typeof patch === 'function' ? patch(c) : patch) } } };
}

function reducer(state, a) {
  switch (a.type) {
    case 'CONVS_LOADED':
      return { ...state, loaded: true, conversations: Object.fromEntries(a.list.map((c) => [c.id, c])) };
    case 'CONV_UPSERT':
      return { ...state, conversations: { ...state.conversations, [a.conv.id]: { ...state.conversations[a.conv.id], ...a.conv } } };
    case 'CONV_PATCH':
      return patchConv(state, a.id, a.patch);
    case 'CONV_REMOVE': {
      const conversations = { ...state.conversations };
      delete conversations[a.id];
      const messages = { ...state.messages };
      delete messages[a.id];
      return { ...state, conversations, messages, activeId: state.activeId === a.id ? null : state.activeId };
    }
    case 'SET_ACTIVE':
      return { ...state, activeId: a.id, infoOpen: a.id ? state.infoOpen && state.activeId === a.id : false };
    case 'SET_INFO':
      return { ...state, infoOpen: a.open };
    case 'SET_JUMP':
      return { ...state, jump: a.jump };
    case 'MSGS_LOADING':
      return { ...state, messages: { ...state.messages, [a.id]: { items: [], hasMore: true, ...state.messages[a.id], loading: true } } };
    case 'MSGS_LOADED': {
      const prev = state.messages[a.id]?.items || [];
      let items;
      if (a.mode === 'older') items = [...a.items, ...prev];
      else if (a.mode === 'merge') {
        // after reconnect: keep pending local messages, replace server ones with fresh copies
        const fresh = new Map(a.items.map((m) => [m.id, m]));
        const oldKept = prev.filter((m) => !fresh.has(m.id) && (m.pending || m.failed));
        items = [...a.items, ...oldKept];
      } else items = a.items;
      return { ...state, messages: { ...state.messages, [a.id]: { items, hasMore: a.mode === 'merge' ? state.messages[a.id]?.hasMore ?? a.hasMore : a.hasMore, loading: false, loaded: true } } };
    }
    case 'MSGS_ERROR':
      return { ...state, messages: { ...state.messages, [a.id]: { ...state.messages[a.id], loading: false, error: a.error } } };
    case 'MSG_ADD': {
      const m = a.message;
      let next = state;
      if (state.messages[m.conversationId]) {
        next = patchMessages(state, m.conversationId, (items) => {
          const i = items.findIndex((x) => x.id === m.id || (m.clientId && x.clientId === m.clientId));
          if (i >= 0) {
            const copy = items.slice();
            copy[i] = { ...m, localPreview: items[i].localPreview && !m.media ? items[i].localPreview : undefined };
            return copy;
          }
          return [...items, m];
        });
      }
      if (!a.local || next.conversations[m.conversationId]) {
        next = patchConv(next, m.conversationId, (c) => ({
          lastMessage: m,
          lastMessageAt: m.createdAt,
          unreadCount: a.incrementUnread ? (c.unreadCount || 0) + 1 : c.unreadCount,
        }));
      }
      return next;
    }
    case 'MSG_PATCH': {
      const next = patchMessages(state, a.convId, (items) => items.map((m) => (m.id === a.id || m.clientId === a.id ? { ...m, ...a.patch } : m)));
      const conv = next.conversations[a.convId];
      if (conv?.lastMessage && (conv.lastMessage.id === a.id || conv.lastMessage.clientId === a.id)) return patchConv(next, a.convId, { lastMessage: { ...conv.lastMessage, ...a.patch } });
      return next;
    }
    case 'MSG_REMOVE': {
      const next = patchMessages(state, a.convId, (items) => items.filter((m) => m.id !== a.id && m.clientId !== a.id));
      const conv = next.conversations[a.convId];
      if (conv?.lastMessage?.id === a.id) {
        const items = next.messages[a.convId]?.items || [];
        return patchConv(next, a.convId, { lastMessage: items[items.length - 1] || null });
      }
      return next;
    }
    case 'STATUS_UPDATES': {
      const map = new Map(a.updates.map((u) => [u.id, u.status]));
      let next = patchMessages(state, a.convId, (items) => items.map((m) => (map.has(m.id) ? { ...m, status: map.get(m.id) } : m)));
      const conv = next.conversations[a.convId];
      if (conv?.lastMessage && map.has(conv.lastMessage.id)) next = patchConv(next, a.convId, { lastMessage: { ...conv.lastMessage, status: map.get(conv.lastMessage.id) } });
      return next;
    }
    case 'TYPING': {
      const cur = { ...(state.typing[a.convId] || {}) };
      if (a.on) cur[a.userId] = { name: a.name, kind: a.kind };
      else delete cur[a.userId];
      return { ...state, typing: { ...state.typing, [a.convId]: cur } };
    }
    case 'USER_PATCH': {
      const conversations = {};
      for (const [id, c] of Object.entries(state.conversations)) {
        let changed = false;
        const participants = c.participants.map((p) => {
          if (p.id !== a.userId) return p;
          changed = true;
          return { ...p, ...a.patch };
        });
        if (!changed) {
          conversations[id] = c;
          continue;
        }
        const nc = { ...c, participants };
        if (c.type === 'private' && c.otherUserId === a.userId) {
          if (a.patch.name) nc.name = a.patch.name;
          if ('avatar' in a.patch) nc.avatar = a.patch.avatar;
        }
        conversations[id] = nc;
      }
      return { ...state, conversations };
    }
    case 'RESET':
      return initial;
    default:
      return state;
  }
}

let tempCounter = 0;
const tempId = () => `tmp-${Date.now()}-${++tempCounter}`;

export function ChatProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const { socket } = useSocket();
  const { user } = useAuth();
  const ui = useUI();
  const stateRef = useRef(state);
  stateRef.current = state;
  const typingTimers = useRef({});
  const meId = user?.id;

  const isViewing = (convId) => stateRef.current.activeId === convId && document.visibilityState === 'visible';

  // ---------------- actions ----------------
  const actions = useMemo(() => {
    const loadConversations = async () => {
      const { conversations } = await conversationApi.list();
      dispatch({ type: 'CONVS_LOADED', list: conversations });
    };

    const fetchConversation = async (id) => {
      const { conversation } = await conversationApi.get(id);
      dispatch({ type: 'CONV_UPSERT', conv: conversation });
      return conversation;
    };

    const loadMessages = async (id, mode = 'initial') => {
      const page = stateRef.current.messages[id];
      if (page?.loading) return;
      if (mode === 'older' && (!page?.hasMore || !page.items.length)) return;
      dispatch({ type: 'MSGS_LOADING', id });
      try {
        const firstReal = page?.items.find((m) => !m.pending && !m.failed);
        const params = { limit: MESSAGE_PAGE_SIZE, ...(mode === 'older' && firstReal ? { before: firstReal.id } : {}) };
        const r = await messageApi.list(id, params);
        dispatch({ type: 'MSGS_LOADED', id, items: r.messages, hasMore: r.hasMore, mode });
        return r;
      } catch (err) {
        dispatch({ type: 'MSGS_ERROR', id, error: err.message });
        throw err;
      }
    };

    const markRead = (id) => {
      const c = stateRef.current.conversations[id];
      if (!c) return;
      dispatch({ type: 'CONV_PATCH', id, patch: { unreadCount: 0 } });
      if (socket?.connected) socket.emit('message:read', { conversationId: id });
      else conversationApi.read(id).catch(() => {});
    };

    const openChat = async (id) => {
      dispatch({ type: 'SET_ACTIVE', id });
      if (!stateRef.current.conversations[id]) await fetchConversation(id).catch(() => ui.error(t('list.chatNotFound')));
      if (!stateRef.current.messages[id]?.loaded) await loadMessages(id).catch((e) => ui.error(e.message));
      markRead(id);
    };

    const closeChat = () => dispatch({ type: 'SET_ACTIVE', id: null });

    const startPrivateChat = async (userId) => {
      const { conversation } = await conversationApi.openPrivate(userId);
      dispatch({ type: 'CONV_UPSERT', conv: conversation });
      await openChat(conversation.id);
      return conversation;
    };

    const sendText = async (convId, text, replyTo) => {
      const clientId = tempId();
      dispatch({
        type: 'MSG_ADD',
        local: true,
        message: { id: clientId, clientId, conversationId: convId, senderId: meId, type: 'text', text, replyTo: replyTo ? toReply(replyTo) : null, reactions: [], status: 'pending', pending: true, createdAt: new Date().toISOString() },
      });
      try {
        const res = await emitAck(socket, 'message:send', { conversationId: convId, type: 'text', text, replyTo: replyTo?.id, clientId });
        dispatch({ type: 'MSG_ADD', message: { ...res.message, clientId } });
      } catch (err) {
        dispatch({ type: 'MSG_PATCH', convId, id: clientId, patch: { pending: false, failed: true, error: err.message, status: 'failed' } });
        ui.error(err.message);
      }
    };

    /** Optimistic media message: shows a local preview with upload progress, then replaces it. */
    const sendMedia = async (convId, file, { type, caption = '', duration, replyTo } = {}) => {
      const clientId = tempId();
      const localPreview = URL.createObjectURL(file);
      dispatch({
        type: 'MSG_ADD',
        local: true,
        message: {
          id: clientId,
          clientId,
          conversationId: convId,
          senderId: meId,
          type,
          text: caption,
          localPreview,
          media: { url: localPreview, kind: type === 'voice' ? 'audio' : type, fileName: file.name, size: file.size, duration },
          replyTo: replyTo ? toReply(replyTo) : null,
          reactions: [],
          status: 'pending',
          pending: true,
          progress: 0,
          createdAt: new Date().toISOString(),
        },
      });
      try {
        const up = await uploadApi.upload(file, {
          duration,
          onProgress: (p) => dispatch({ type: 'MSG_PATCH', convId, id: clientId, patch: { progress: p } }),
        });
        const res = await emitAck(socket, 'message:send', { conversationId: convId, type, text: caption, mediaToken: up.mediaToken, replyTo: replyTo?.id, clientId });
        dispatch({ type: 'MSG_ADD', message: { ...res.message, clientId } });
      } catch (err) {
        dispatch({ type: 'MSG_PATCH', convId, id: clientId, patch: { pending: false, failed: true, error: err.message, status: 'failed' } });
        ui.error(err.message);
      }
    };

    const discardFailed = (convId, id) => dispatch({ type: 'MSG_REMOVE', convId, id });

    const editMessage = async (msg, text) => {
      await emitAck(socket, 'message:edit', { messageId: msg.id, text });
    };
    const deleteMessage = async (msg, scope) => {
      await emitAck(socket, 'message:delete', { messageId: msg.id, scope });
    };
    const react = async (msg, emoji) => {
      await emitAck(socket, 'message:reaction', { messageId: msg.id, emoji });
    };
    const toggleStar = async (msg) => {
      const r = await messageApi.star(msg.id);
      dispatch({ type: 'MSG_PATCH', convId: msg.conversationId, id: msg.id, patch: { starred: r.starred } });
      ui.success(r.starred ? t('list.starredToast') : t('list.unstarredToast'));
    };
    const forward = async (msg, conversationIds) => {
      await messageApi.forward(msg.id, conversationIds);
      ui.success(conversationIds.length > 1 ? t('list.forwardedToToast', { n: conversationIds.length }) : t('list.forwardedToast'));
    };

    const chatAction = async (id, action, extra) => {
      const r = action === 'delete' ? await conversationApi.remove(id) : await conversationApi.action(id, action, extra);
      if (action === 'delete') dispatch({ type: 'CONV_REMOVE', id });
      else {
        dispatch({ type: 'CONV_UPSERT', conv: r.conversation });
        if (action === 'clear') dispatch({ type: 'MSGS_LOADED', id, items: [], hasMore: false });
      }
    };

    const jumpTo = async (convId, messageId) => {
      await openChat(convId);
      dispatch({ type: 'SET_JUMP', jump: { convId, messageId, at: Date.now() } });
    };

    return {
      loadConversations,
      fetchConversation,
      loadMessages,
      loadOlder: (id) => loadMessages(id, 'older'),
      markRead,
      openChat,
      closeChat,
      startPrivateChat,
      sendText,
      sendMedia,
      discardFailed,
      editMessage,
      deleteMessage,
      react,
      toggleStar,
      forward,
      chatAction,
      jumpTo,
      clearJump: () => dispatch({ type: 'SET_JUMP', jump: null }),
      setInfoOpen: (open) => dispatch({ type: 'SET_INFO', open }),
      upsertConversation: (conv) => dispatch({ type: 'CONV_UPSERT', conv }),
      removeConversation: (id) => dispatch({ type: 'CONV_REMOVE', id }),
      sendTyping: (convId, on, kind = 'typing') => socket?.emit(on ? 'typing:start' : 'typing:stop', { conversationId: convId, kind }),
    };
  }, [socket, meId, ui]);

  // ---------------- initial load ----------------
  useEffect(() => {
    if (!meId) return;
    dispatch({ type: 'RESET' });
    actions.loadConversations().catch((e) => ui.error(e.message));
  }, [meId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------- socket events ----------------
  useEffect(() => {
    if (!socket) return undefined;
    let firstConnect = true;
    const userRefresh = {};

    const handlers = {
      connect: async () => {
        if (firstConnect) {
          firstConnect = false;
          return;
        }
        // Reconnected → synchronise anything missed while offline
        await actions.loadConversations().catch(() => {});
        const active = stateRef.current.activeId;
        if (active) {
          const r = await messageApi.list(active, { limit: MESSAGE_PAGE_SIZE }).catch(() => null);
          if (r) dispatch({ type: 'MSGS_LOADED', id: active, items: r.messages, hasMore: r.hasMore, mode: 'merge' });
          actions.markRead(active);
        }
      },
      'message:new': async (m) => {
        if (!stateRef.current.conversations[m.conversationId]) {
          await actions.fetchConversation(m.conversationId).catch(() => null);
          if (stateRef.current.messages[m.conversationId]) dispatch({ type: 'MSG_ADD', message: m });
          return;
        }
        const mine = m.senderId === meId;
        const viewing = isViewing(m.conversationId);
        dispatch({ type: 'MSG_ADD', message: m, incrementUnread: !mine && !viewing && m.type !== 'system' });
        if (!mine) {
          dispatch({ type: 'TYPING', convId: m.conversationId, userId: m.senderId, on: false });
          if (viewing) socket.emit('message:read', { conversationId: m.conversationId });
        }
      },
      'message:read': ({ conversationId, updates, readerId }) => {
        dispatch({ type: 'STATUS_UPDATES', convId: conversationId, updates });
        if (readerId === meId) dispatch({ type: 'CONV_PATCH', id: conversationId, patch: { unreadCount: 0 } }); // read on another device
      },
      'message:delivered': ({ conversationId, updates }) => dispatch({ type: 'STATUS_UPDATES', convId: conversationId, updates }),
      'message:edit': ({ conversationId, messageId, text, editedAt }) => dispatch({ type: 'MSG_PATCH', convId: conversationId, id: messageId, patch: { text, editedAt } }),
      'message:delete': ({ conversationId, messageId, scope }) => {
        if (scope === 'me') dispatch({ type: 'MSG_REMOVE', convId: conversationId, id: messageId });
        else dispatch({ type: 'MSG_PATCH', convId: conversationId, id: messageId, patch: { deleted: true, text: '', media: null, reactions: [], replyTo: null } });
      },
      'message:reaction': ({ conversationId, messageId, reactions }) => dispatch({ type: 'MSG_PATCH', convId: conversationId, id: messageId, patch: { reactions } }),
      'typing:start': ({ conversationId, userId, name, kind }) => {
        dispatch({ type: 'TYPING', convId: conversationId, userId, name, kind, on: true });
        const key = `${conversationId}:${userId}`;
        clearTimeout(typingTimers.current[key]);
        typingTimers.current[key] = setTimeout(() => dispatch({ type: 'TYPING', convId: conversationId, userId, on: false }), 6000);
      },
      'typing:stop': ({ conversationId, userId }) => dispatch({ type: 'TYPING', convId: conversationId, userId, on: false }),
      'user:online': ({ userId }) => dispatch({ type: 'USER_PATCH', userId, patch: { isOnline: true } }),
      'user:offline': ({ userId, lastSeen }) => dispatch({ type: 'USER_PATCH', userId, patch: { isOnline: false, ...(lastSeen ? { lastSeen } : {}) } }),
      'user:updated': ({ id, name }) => {
        if (id === meId) return;
        dispatch({ type: 'USER_PATCH', userId: id, patch: { name } });
        clearTimeout(userRefresh[id]);
        userRefresh[id] = setTimeout(() => {
          userApi.get(id).then(({ user: u }) => dispatch({ type: 'USER_PATCH', userId: id, patch: { name: u.name, avatar: u.avatar, about: u.about, lastSeen: u.lastSeen } })).catch(() => {});
        }, 400);
      },
      'conversation:updated': (conv) => dispatch({ type: 'CONV_UPSERT', conv }),
      'conversation:removed': ({ id }) => {
        if (stateRef.current.activeId === id) ui.toast(t('list.leftChatToast'));
        dispatch({ type: 'CONV_REMOVE', id });
      },
    };
    for (const [e, h] of Object.entries(handlers)) socket.on(e, h);
    return () => {
      for (const [e, h] of Object.entries(handlers)) socket.off(e, h);
    };
  }, [socket, meId, actions, ui]);

  // Mark the open chat as read when the tab becomes visible again
  useEffect(() => {
    const onVisible = () => {
      const id = stateRef.current.activeId;
      if (document.visibilityState === 'visible' && id && stateRef.current.conversations[id]?.unreadCount) actions.markRead(id);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [actions]);

  return (
    <ActionsCtx.Provider value={actions}>
      <StateCtx.Provider value={state}>{children}</StateCtx.Provider>
    </ActionsCtx.Provider>
  );
}

function toReply(m) {
  return { id: m.id, senderId: m.senderId, senderName: m.senderName, type: m.type, text: m.text, media: m.media ? { kind: m.media.kind, fileName: m.media.fileName, thumbnailUrl: m.media.thumbnailUrl } : null };
}

// eslint-disable-next-line react-refresh/only-export-components
export const useChatState = () => useContext(StateCtx);
// eslint-disable-next-line react-refresh/only-export-components
export const useChatActions = () => useContext(ActionsCtx);

/** Sorted, filtered conversation list (pinned first). */
// eslint-disable-next-line react-refresh/only-export-components
export function useSortedConversations({ archived = false } = {}) {
  const { conversations } = useChatState();
  return useMemo(
    () =>
      Object.values(conversations)
        .filter((c) => Boolean(c.archived) === archived && (c.lastMessage || c.type === 'group' || c.unreadCount))
        .sort((a, b) => {
          if (!archived && Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
          return new Date(b.lastMessage?.createdAt || b.lastMessageAt || b.createdAt) - new Date(a.lastMessage?.createdAt || a.lastMessageAt || a.createdAt);
        }),
    [conversations, archived]
  );
}
