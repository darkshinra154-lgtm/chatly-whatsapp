import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { channelsApi } from '../../services/api';
import { useChatActions } from '../../context/ChatContext';
import { useUI } from '../../context/UIContext';
import { Avatar, Button, Field, Modal, inputCls } from '../common/ui';

export default function CreateChannelModal({ onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const chat = useChatActions();
  const ui = useUI();

  useEffect(() => {
    if (!image) return setPreview(null);
    const u = URL.createObjectURL(image);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [image]);

  const create = async () => {
    if (!name.trim()) return ui.error('Please enter a channel name');
    setBusy(true);
    try {
      const { conversation } = await channelsApi.create({ name: name.trim(), description: description.trim() }, image);
      chat.upsertConversation(conversation);
      chat.openChat(conversation.id);
      ui.success('Channel created');
      onClose();
    } catch (err) {
      ui.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="New channel"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={create} loading={busy}>
            Create channel
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex justify-center">
          <label className="relative cursor-pointer" title="Add channel icon">
            <Avatar name={name || 'C'} src={preview} group={!preview} size={110} />
            <span className="absolute right-1 bottom-1 grid h-9 w-9 place-items-center rounded-full bg-brand text-white shadow">
              <Camera size={16} />
            </span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => setImage(e.target.files?.[0] || null)} />
          </label>
        </div>
        <Field label="Channel name">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Chatly News" autoFocus className={inputCls} />
        </Field>
        <Field label="Description" hint="Followers see this in the channel directory.">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} placeholder="What is this channel about?" className={`${inputCls} resize-none`} />
        </Field>
        <p className="text-sm text-ink-2">You are the owner — only you can post, and followers can react to your updates.</p>
      </div>
    </Modal>
  );
}
