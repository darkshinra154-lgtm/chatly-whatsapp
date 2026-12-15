import { ArrowLeft, Info, BellOff, Bell, Pin, PinOff, Archive, Eraser, Trash2, LogOut, Mic } from 'lucide-react';
import { useChatActions } from '../../context/ChatContext';
import { useCall } from '../../context/CallContext';
import { useUI } from '../../context/UIContext';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { groupApi, channelsApi } from '../../services/api';
import { Avatar, IconButton, Menu } from '../common/ui';
import { IconMenu, IconPhone, IconSearch, IconVideo } from '../common/icons';
import { lastSeenText } from '../../utils/format';
import { t } from '../../i18n';

export default function ChatHeader({ conversation: c, typing, onSearch }) {
  const chat = useChatActions();
  const { startCall, call } = useCall();
  const { user } = useAuth();
  const { connected } = useSocket();
  const ui = useUI();
  const other = c.type === 'private' ? c.participants.find((p) => p.id === c.otherUserId) : null;
  const isChannel = c.type === 'channel';
  const typers = isChannel ? [] : Object.values(typing || {});

  let subtitle;
  if (!connected) subtitle = t('chat.subtitle.connecting');
  else if (typers.length) {
    const typer = typers[0];
    const verb = typer.kind === 'recording' ? t('chat.subtitle.recording') : t('chat.subtitle.typing');
    subtitle = (
      <span className="flex items-center gap-1 text-brand">
        {typer.kind === 'recording' && <Mic size={13} />}
        {c.type === 'group' ? t('chat.subtitle.userTyping', { name: typer.name.split(' ')[0] }) : verb}
      </span>
    );
  } else if (isChannel) subtitle = t('chat.followers', { n: (c.followersCount || c.participants.length || 1).toLocaleString() });
  else if (other) subtitle = lastSeenText(other) || t('chat.tapForInfo');
  else subtitle = c.participants.map((p) => (p.id === user.id ? t('common.you') : p.name)).join(', ');

  const action = async (name, extra) => {
    try {
      if (name === 'clear' && !(await ui.confirm({ title: t('chat.clearConfirm'), message: t('chat.clearNote'), confirmLabel: t('chat.clearChat'), danger: true }))) return;
      if (name === 'delete' && !(await ui.confirm({ title: t('chat.deleteConfirm'), message: t('chat.deleteNote'), confirmLabel: t('chat.deleteChat'), danger: true }))) return;
      if (name === 'mute') {
        const hours = await ui.confirm({ title: t('chat.muteTitle'), options: [{ label: t('chat.hours8'), value: 8 }, { label: t('chat.week1'), value: 168 }, { label: t('chat.always'), value: -1 }] });
        if (!hours) return;
        extra = { muteHours: hours > 0 ? hours : 0 };
      }
      await chat.chatAction(c.id, name, extra);
      if (name === 'delete' || name === 'archive') chat.closeChat();
    } catch (err) {
      ui.error(err.message);
    }
  };

  const leave = async () => {
    if (!(await ui.confirm({ title: t('chat.exitConfirm', { name: c.name }), message: t('chat.exitNote'), confirmLabel: t('chat.exitGroup'), danger: true }))) return;
    try {
      await groupApi.leave(c.id);
      chat.removeConversation(c.id);
    } catch (err) {
      ui.error(err.message);
    }
  };

  const inCall = call.status !== 'idle' && call.status !== 'ended';

  const unfollowChannel = async () => {
    if (!(await ui.confirm({ title: t('chat.unfollowConfirm', { name: c.name }), message: t('chat.unfollowNote'), confirmLabel: t('chat.unfollow'), danger: true }))) return;
    try {
      await channelsApi.unfollow(c.id);
      chat.removeConversation(c.id);
    } catch (err) {
      ui.error(err.message);
    }
  };

  const deleteChannel = async () => {
    if (!(await ui.confirm({ title: t('chat.deleteChannelConfirm', { name: c.name }), message: t('chat.deleteChannelNote'), confirmLabel: t('chat.deleteChannel'), danger: true }))) return;
    try {
      await channelsApi.remove(c.id);
      chat.removeConversation(c.id);
    } catch (err) {
      ui.error(err.message);
    }
  };

  return (
    <header className="z-10 flex h-[60px] shrink-0 items-center gap-1 border-l border-line bg-panel-2 px-2 md:h-[64px] md:px-4">
      <IconButton icon={ArrowLeft} label={t("chat.back")} onClick={chat.closeChat} className="md:hidden" />
      <button onClick={() => !isChannel && chat.setInfoOpen(true)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left" title={isChannel ? c.name : t('chat.contactInfo')}>
        <Avatar user={other || { id: c.id, name: c.name, avatar: c.avatar }} group={c.type === 'group' && !c.avatar} size={40} />
        <div className="min-w-0">
          <div className="truncate text-[16px] font-medium">{c.name}</div>
          <div className="truncate text-[13px] text-ink-2">{subtitle}</div>
        </div>
      </button>
      {c.type === 'private' && (
        <>
          <IconButton icon={IconVideo} label={t("chat.videoCall")} disabled={inCall} onClick={() => startCall(c, 'video')} />
          <IconButton icon={IconPhone} label={t("chat.voiceCall")} disabled={inCall} onClick={() => startCall(c, 'voice')} />
        </>
      )}
      <IconButton icon={IconSearch} label={t("chat.searchInChat")} onClick={onSearch} className="hidden sm:grid" />
      <Menu
        trigger={<IconButton icon={IconMenu} label={t("chat.moreOptions")} />}
        items={[
          !isChannel && { label: c.type === 'group' ? t('info.groupInfo') : t('chat.contactInfo'), icon: Info, onClick: () => chat.setInfoOpen(true) },
          { label: t('chat.search'), icon: IconSearch, onClick: onSearch },
          c.muted ? { label: t('chat.unmuteNotifications'), icon: Bell, onClick: () => action('unmute') } : { label: t('chat.muteTitle'), icon: BellOff, onClick: () => action('mute') },
          c.pinned ? { label: t('chat.unpinChat'), icon: PinOff, onClick: () => action('unpin') } : { label: t('chat.pinChat'), icon: Pin, onClick: () => action('pin') },
          { label: c.archived ? t('chat.unarchiveChat') : t('chat.archiveChat'), icon: Archive, onClick: () => action(c.archived ? 'unarchive' : 'archive') },
          { label: t('chat.clearChat'), icon: Eraser, onClick: () => action('clear') },
          isChannel
            ? c.admins?.includes(user.id)
              ? { label: t('chat.deleteChannel'), icon: Trash2, danger: true, onClick: deleteChannel }
              : { label: t('chat.unfollow'), icon: LogOut, danger: true, onClick: unfollowChannel }
            : c.type === 'private'
              ? { label: t('chat.deleteChat'), icon: Trash2, danger: true, onClick: () => action('delete') }
              : { label: t('chat.exitGroup'), icon: LogOut, danger: true, onClick: leave },
        ]}
      />
    </header>
  );
}
