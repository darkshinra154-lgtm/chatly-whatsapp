import { useCallback, useEffect, useState } from 'react';
import { Archive, ArrowLeft, Bell, MoreVertical, Users, Star, Settings, LogOut, MessageCircle, Search, X } from 'lucide-react';
import { useChatActions, useChatState, useSortedConversations } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/UIContext';
import { useNotifications } from '../../context/NotificationContext';
import { useDebounce, useIsMobile } from '../../hooks';
import { searchApi } from '../../services/api';
import { EmptyState, IconButton, Menu, Skeleton } from '../common/ui';
import { IconArchive, IconChats, IconMenu, IconNewChat, IconSearch } from '../common/icons';
import ChatListItem from './ChatListItem';
import SearchResults from './SearchResults';
import { t } from '../../i18n';

const FILTERS = () => [
  { id: 'all', label: t('chats.all') },
  { id: 'unread', label: t('chats.unread') },
  { id: 'groups', label: t('chats.groups') },
];

export default function ChatsSection({ archived = false, onNavigate }) {
  const { activeId, loaded, typing, conversations } = useChatState();
  const chat = useChatActions();
  const { user, logout } = useAuth();
  const ui = useUI();
  const { unreadCount } = useNotifications();
  const isMobile = useIsMobile();
  const list = useSortedConversations({ archived });
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const debounced = useDebounce(q.trim(), 300);
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const archivedCount = Object.values(conversations).filter((c) => c.archived && c.type !== 'channel').length;
  const archivedUnread = Object.values(conversations).filter((c) => c.archived && c.unreadCount > 0 && c.type !== 'channel').length;

  useEffect(() => {
    if (!debounced) {
      setResults(null);
      return undefined;
    }
    const ctrl = new AbortController();
    setSearching(true);
    searchApi
      .global(debounced, undefined, ctrl.signal)
      .then(setResults)
      .catch((e) => e.name !== 'CanceledError' && setResults({ error: e.message }))
      .finally(() => setSearching(false));
    return () => ctrl.abort();
  }, [debounced]);

  const onAction = useCallback(
    async (id, action) => {
      try {
        if (action === 'read') return chat.markRead(id);
        if (action === 'delete') {
          const ok = await ui.confirm({ title: t('chat.deleteTitle'), message: t('chat.deleteText'), confirmLabel: t('chat.deleteChat'), danger: true });
          if (!ok) return;
        }
        if (action === 'mute') {
          const hours = await ui.confirm({
            title: t('chat.muteTitle'),
            message: t('chat.muteText'),
            options: [
              { label: t('chat.mute8h'), value: 8 },
              { label: t('chat.mute1w'), value: 168 },
              { label: t('chat.muteAlways'), value: -1 },
            ],
          });
          if (!hours) return;
          return chat.chatAction(id, 'mute', { muteHours: hours > 0 ? hours : 0 });
        }
        await chat.chatAction(id, action);
        const labels = { archive: t('chat.toast.archived'), unarchive: t('chat.toast.unarchived'), pin: t('chat.toast.pinned'), unpin: t('chat.toast.unpinned'), unmute: t('chat.toast.unmuted'), delete: t('chat.toast.deleted') };
        if (labels[action]) ui.toast(labels[action]);
      } catch (err) {
        ui.error(err.message);
      }
    },
    [chat, ui]
  );

  const filtered = list.filter((c) => c.type !== 'channel' && (filter === 'unread' ? c.unreadCount > 0 : filter === 'groups' ? c.type === 'group' : true));

  const menuItems = [
    { label: t('chat.menu.newGroup'), icon: Users, onClick: () => onNavigate('newGroup') },
    { label: t('chat.menu.starred'), icon: Star, onClick: () => onNavigate('starred') },
    { label: t('chat.menu.archived'), icon: IconArchive, onClick: () => onNavigate('archived') },
    { label: t('chat.menu.settings'), icon: Settings, onClick: () => onNavigate('settings') },
    {
      label: t('chat.menu.logOut'),
      icon: LogOut,
      danger: true,
      onClick: async () => (await ui.confirm({ title: t('chat.logoutTitle'), message: t('chat.logoutText', { name: user.name }), confirmLabel: t('chat.menu.logOut'), danger: true })) && logout(),
    },
  ];

  const counts = {
    all: list.filter((c) => !c.archived && c.type !== 'channel').length,
    unread: list.filter((c) => !c.archived && c.unreadCount > 0 && c.type !== 'channel').length,
    groups: list.filter((c) => !c.archived && c.type === 'group').length,
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <header className="flex h-[60px] shrink-0 items-center gap-1.5 px-4 md:h-[64px]">
        {archived ? (
          <>
            <IconButton icon={ArrowLeft} label={t('common.back')} onClick={() => onNavigate('chats')} />
            <h1 className="flex-1 pl-1 text-[19px] font-semibold">{t('chats.archivedTitle')}</h1>
          </>
        ) : (
          <>
            <h1 className={`flex-1 pl-1 text-[22px] font-bold ${isMobile ? 'text-brand-dark dark:text-ink' : ''}`}>{isMobile ? t('appName') : t('nav.chats')}</h1>
            {isMobile && <IconButton icon={Bell} label={t('nav.notifications')} onClick={() => onNavigate('notifications')} badge={unreadCount} />}
            {!isMobile && <IconButton icon={IconNewChat} label={t('nav.newChat')} onClick={() => onNavigate('newChat')} />}
            <Menu trigger={<IconButton icon={IconMenu} label={t('chat.moreOptions')} />} items={menuItems} />
          </>
        )}
      </header>

      {!archived && (
        <div className="px-3 pb-2">
          <div className="flex h-9 items-center gap-3 rounded-lg bg-panel-2 px-3 text-icon">
            <IconSearch size={17} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('chats.searchPlaceholder')}
              className="min-w-0 flex-1 bg-transparent text-[14.5px] text-ink outline-none placeholder:text-ink-2"
            />
            {q && (
              <button onClick={() => setQ('')} aria-label={t('common.clearSearch')} className="text-icon">
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      )}

      {!archived && !results && (
        <div className="flex gap-2 px-3 pb-2">
          {FILTERS().map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm transition ${filter === f.id ? 'bg-brand/15 font-medium text-brand-dark dark:text-accent' : 'bg-panel-2 text-ink-2 hover:bg-hover'}`}
            >
              {f.label}
              {counts[f.id] > 0 && <span className={`text-xs ${filter === f.id ? 'text-brand-dark dark:text-accent' : 'text-ink-2'}`}>{counts[f.id]}</span>}
            </button>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {results || searching ? (
          <SearchResults results={results} loading={searching} query={debounced} onDone={() => setQ('')} />
        ) : !loaded ? (
          <Skeleton rows={8} />
        ) : (
          <>
            {archived && <p className="px-6 py-3 text-center text-[13px] text-ink-2">{t('chats.archivedNote')}</p>}
            {!archived && archivedCount > 0 && filter === 'all' && (
              <button onClick={() => onNavigate('archived')} className="flex h-12 w-full items-center gap-6 px-6 hover:bg-hover">
                <IconArchive size={20} className="text-brand" />
                <span className="flex-1 text-left">{t('chats.archivedTitle')}</span>
                {archivedUnread > 0 && <span className="text-xs font-medium text-brand">{archivedUnread}</span>}
              </button>
            )}
            {filtered.map((c) => (
              <ChatListItem key={c.id} conv={c} active={c.id === activeId} meId={user.id} typing={typing[c.id]} onOpen={chat.openChat} onAction={onAction} />
            ))}
            {filtered.length === 0 &&
              (archived ? (
                <EmptyState icon={Archive} title={t('chats.noArchived')} />
              ) : filter !== 'all' ? (
                <EmptyState icon={Search} title={filter === 'unread' ? t('chats.noUnread') : t('chats.noGroups')} />
              ) : (
                <EmptyState
                  icon={MessageCircle}
                  title={t('chats.noChats')}
                  text={t('chats.noChatsText')}
                  action={
                    <button onClick={() => onNavigate('newChat')} className="mt-2 rounded-full bg-brand px-5 py-2 text-sm font-medium text-white">
                      {t('chats.startChat')}
                    </button>
                  }
                />
              ))}
          </>
        )}
      </div>

      {isMobile && !archived && (
        <button onClick={() => onNavigate('newChat')} aria-label={t('nav.newChat')} className="absolute right-4 bottom-4 grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-lg active:scale-95">
          <IconNewChat size={26} />
        </button>
      )}
    </div>
  );
}
