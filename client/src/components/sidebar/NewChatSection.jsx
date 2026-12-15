import { useEffect, useState } from 'react';
import { Users, UserSearch } from 'lucide-react';
import { useChatActions } from '../../context/ChatContext';
import { useUI } from '../../context/UIContext';
import { useDebounce } from '../../hooks';
import { userApi } from '../../services/api';
import { Avatar, EmptyState, SearchInput, SectionHeader, Skeleton } from '../common/ui';
import { t } from '../../i18n';

export default function NewChatSection({ onBack, onNewGroup }) {
  const chat = useChatActions();
  const ui = useUI();
  const [q, setQ] = useState('');
  const debounced = useDebounce(q.trim(), 250);
  const [users, setUsers] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    userApi
      .search(debounced, ctrl.signal)
      .then((r) => setUsers(r.users))
      .catch((e) => e.name !== 'CanceledError' && ui.error(e.message));
    return () => ctrl.abort();
  }, [debounced, ui]);

  const start = async (u) => {
    setBusy(u.id);
    try {
      await chat.startPrivateChat(u.id);
      onBack();
    } catch (e) {
      ui.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SectionHeader title={t('nav.newChat')} onBack={onBack} />
      <SearchInput value={q} onChange={setQ} placeholder={t('newchat.searchPlaceholder')} autoFocus />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!q && (
          <button onClick={onNewGroup} className="flex w-full items-center gap-4 px-4 py-3 hover:bg-hover">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-brand text-white">
              <Users size={22} />
            </span>
            <span className="text-[16px]">{t('newchat.newGroup')}</span>
          </button>
        )}
        <div className="px-6 pt-4 pb-2 text-[13px] font-medium tracking-wide text-brand uppercase">{t('newchat.people')}</div>
        {users === null ? (
          <Skeleton rows={6} />
        ) : users.length === 0 ? (
          <EmptyState icon={UserSearch} title={t('newchat.noPeople')} text={q ? t('newchat.tryDifferent') : t('newchat.nobodyYet')} />
        ) : (
          users.map((u) => (
            <button key={u.id} disabled={busy === u.id} onClick={() => start(u)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover disabled:opacity-60">
              <Avatar user={u} size={46} online={u.isOnline} />
              <div className="min-w-0 flex-1 border-b border-line pb-2.5">
                <div className="truncate text-[16px]">{u.name}</div>
                <div className="truncate text-[13px] text-ink-2">{u.about ?? `@${u.username}`}</div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
