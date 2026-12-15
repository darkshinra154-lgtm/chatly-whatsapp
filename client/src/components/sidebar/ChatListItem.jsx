import { memo } from 'react';
import { BellOff, Pin, ChevronDown, Archive, ArchiveRestore, PinOff, Bell, Trash2, CheckCheck, Mic } from 'lucide-react';
import { Avatar, Menu } from '../common/ui';
import { Ticks } from '../messages/Ticks';
import { listTime, messagePreview } from '../../utils/format';
import { t } from '../../i18n';

function ChatListItem({ conv, active, meId, typing, onOpen, onAction }) {
  const last = conv.lastMessage;
  const other = conv.type === 'private' ? conv.participants.find((p) => p.id === conv.otherUserId) : null;
  const typers = conv.type === 'channel' ? [] : Object.values(typing || {});
  let preview;
  if (typers.length) {
    const typer = typers[0];
    const verb = typer.kind === 'recording' ? t('chat.recording') : t('chat.typing');
    preview = (
      <span className="flex items-center gap-1 text-brand">
        {typer.kind === 'recording' && <Mic size={14} />}
        {conv.type === 'group' ? t('chat.userTyping', { name: typer.name.split(' ')[0], verb }) : verb}
      </span>
    );
  } else if (last) {
    const mine = last.senderId === meId;
    const who = conv.type === 'group' && !mine && last.type !== 'system' && last.type !== 'call' ? `${(last.senderName || conv.participants.find((p) => p.id === last.senderId)?.name || '').split(' ')[0]}: ` : '';
    preview = (
      <span className="flex min-w-0 items-center gap-1">
        {mine && !last.deleted && !['system', 'call'].includes(last.type) && conv.type !== 'channel' && <Ticks status={last.status} />}
        <span className="truncate">
          {who}
          {messagePreview(last, meId)}
        </span>
      </span>
    );
  } else preview = conv.type === 'group' ? <span>{conv.description || t('list.groupCreated')}</span> : <span className="italic">{t('list.startChat')}</span>;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(conv.id)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(conv.id)}
      className={`group flex h-[72px] cursor-pointer items-center gap-3 pl-3 outline-none ${active ? 'bg-active' : 'hover:bg-hover focus-visible:bg-hover'}`}
    >
      <Avatar user={other || { id: conv.id, name: conv.name, avatar: conv.avatar }} group={conv.type === 'group' && !conv.avatar} size={49} online={other?.isOnline} />
      <div className="flex h-full min-w-0 flex-1 flex-col justify-center gap-0.5 border-b border-line pr-3">
        <div className="flex items-baseline gap-2">
          <span className={`min-w-0 flex-1 truncate text-[16px] ${conv.unreadCount > 0 ? 'font-medium' : ''}`}>{conv.name}</span>
          <span className={`shrink-0 text-xs ${conv.unreadCount && !conv.muted ? 'font-medium text-brand' : 'text-ink-2'}`}>{listTime(last?.createdAt || conv.lastMessageAt)}</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-ink-2">
          <div className={`min-w-0 flex-1 truncate ${conv.unreadCount > 0 ? 'font-medium text-ink' : ''}`}>{preview}</div>
          {conv.muted && <BellOff size={15} className="shrink-0" />}
          {conv.pinned && <Pin size={15} className="shrink-0 rotate-45" />}
          {conv.unreadCount > 0 && (
            <span className={`grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1.5 text-[11px] font-semibold ${conv.muted ? 'bg-ink-2 text-white' : 'bg-accent text-[#111b21]'}`}>
              {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
            </span>
          )}
          <span onClick={(e) => e.stopPropagation()} className="shrink-0 opacity-100 md:w-0 md:overflow-hidden md:opacity-0 md:transition-all md:group-hover:w-6 md:group-hover:opacity-100">
            <Menu
              trigger={
                <button aria-label={t('list.chatOptions')} className="grid h-6 w-6 place-items-center text-icon">
                  <ChevronDown size={18} />
                </button>
              }
              items={[
                conv.archived ? { label: t('common.unarchive'), icon: ArchiveRestore, onClick: () => onAction(conv.id, 'unarchive') } : { label: t('common.archive'), icon: Archive, onClick: () => onAction(conv.id, 'archive') },
                !conv.archived && (conv.pinned ? { label: t('common.unpin'), icon: PinOff, onClick: () => onAction(conv.id, 'unpin') } : { label: t('common.pin'), icon: Pin, onClick: () => onAction(conv.id, 'pin') }),
                conv.muted ? { label: t('chat.unmuteNotifications'), icon: Bell, onClick: () => onAction(conv.id, 'unmute') } : { label: t('chat.muteNotifications'), icon: BellOff, onClick: () => onAction(conv.id, 'mute') },
                conv.unreadCount > 0 && { label: t('list.markRead'), icon: CheckCheck, onClick: () => onAction(conv.id, 'read') },
                conv.type === 'private' && { label: t('chat.deleteChat'), icon: Trash2, danger: true, onClick: () => onAction(conv.id, 'delete') },
              ]}
            />
          </span>
        </div>
      </div>
    </div>
  );
}

export default memo(ChatListItem);
