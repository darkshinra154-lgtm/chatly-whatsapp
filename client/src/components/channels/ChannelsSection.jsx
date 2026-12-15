import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useChatActions, useChatState } from '../../context/ChatContext';
import { useUI } from '../../context/UIContext';
import { channelsApi } from '../../services/api';
import { Avatar, EmptyState, IconButton, SectionHeader, Skeleton, Spinner } from '../common/ui';
import { IconChannel } from '../common/icons';
import { messagePreview, relativeTime } from '../../utils/format';
import { t } from '../../i18n';

const CreateChannel = lazy(() => import('../groups/CreateChannelModal'));

export default function ChannelsSection() {
  const { conversations, loaded } = useChatState();
  const chat = useChatActions();
  const ui = useUI();
  const [discover, setDiscover] = useState(null);
  const [busy, setBusy] = useState(null);
  const [creating, setCreating] = useState(false);

  const mine = Object.values(conversations).filter((c) => c.type === 'channel');

  const load = useCallback(() => channelsApi.discover().then((r) => setDiscover(r.channels)).catch((e) => ui.error(e.message)), [ui]);
  useEffect(() => {
    load();
  }, [load]);

  const follow = async (id) => {
    setBusy(id);
    try {
      const r = await channelsApi.follow(id);
      chat.upsertConversation(r.conversation);
      chat.openChat(r.conversation.id);
    } catch (e) {
      ui.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const unfollow = async (id) => {
    setBusy(id);
    try {
      await channelsApi.unfollow(id);
      chat.removeConversation(id);
      setDiscover((d) => d && d.map((c) => (c.id === id ? { ...c, following: false, followersCount: Math.max(0, (c.followersCount || 1) - 1) } : c)));
    } catch (e) {
      ui.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const Row = ({ conv, discoverItem }) => {
    const last = conv.lastMessage;
    return (
      <div role="button" tabIndex={0} onClick={() => chat.openChat(conv.id)} onKeyDown={(e) => e.key === 'Enter' && chat.openChat(conv.id)} className="group flex h-[72px] cursor-pointer items-center gap-3 pl-3 outline-none hover:bg-hover focus-visible:bg-hover">
        <Avatar user={{ id: conv.id, name: conv.name, avatar: conv.avatar }} group={!conv.avatar} size={49} />
        <div className="flex h-full min-w-0 flex-1 flex-col justify-center gap-0.5 border-b border-line pr-3">
          <div className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate text-[16px]">{conv.name}</span>
            {last && <span className="shrink-0 text-xs text-ink-2">{relativeTime(last.createdAt)}</span>}
          </div>
          <div className="flex items-center gap-1.5 text-sm text-ink-2">
            <div className="min-w-0 flex-1 truncate">
              {last ? messagePreview(last, '') : conv.description || t('channels.new')}
            </div>
            {discoverItem ? (
              busy === conv.id ? (
                <Spinner size={16} />
              ) : discoverItem.following ? (
                <button onClick={(e) => (e.stopPropagation(), unfollow(conv.id))} className="rounded-full border border-line px-3 py-1 text-[13px] font-medium text-ink-2 hover:bg-hover">
                  Following
                </button>
              ) : (
                <button onClick={(e) => (e.stopPropagation(), follow(conv.id))} className="rounded-full bg-brand px-3 py-1 text-[13px] font-medium text-white hover:bg-brand-dark">
                  Follow
                </button>
              )
            ) : (
              <span className="shrink-0 text-[13px]">{(conv.followersCount || 0).toLocaleString()} followers</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const others = (discover || []).filter((c) => !c.following && !conversations[c.id]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <SectionHeader
        title={t("channels.title")}
        actions={<IconButton icon={Plus} label={t("channels.create")} onClick={() => setCreating(true)} />}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {mine.length > 0 && <div className="px-6 pb-2 pt-3 text-[13px] font-medium uppercase tracking-wide text-brand">{t("channels.yours")}</div>}
        {loaded ? mine.map((c) => <Row key={c.id} conv={c} />) : <Skeleton rows={3} />}

        <div className="px-6 pb-2 pt-3 text-[13px] font-medium uppercase tracking-wide text-brand">{t("channels.discover")}</div>
        {discover === null ? (
          <Skeleton rows={4} />
        ) : others.length === 0 ? (
          <EmptyState icon={IconChannel} title={t("channels.noOthers")} text={t("channels.emptyText")} />
        ) : (
          others.map((c) => <Row key={c.id} conv={c} discoverItem={c} />)
        )}
        <div className="h-6" />
      </div>

      {creating && (
        <Suspense fallback={null}>
          <CreateChannel onClose={() => setCreating(false)} />
        </Suspense>
      )}
    </div>
  );
}
