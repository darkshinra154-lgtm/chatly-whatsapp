import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { channelsApi } from '../../services/api';
import { useChatActions } from '../../context/ChatContext';
import { useUI } from '../../context/UIContext';
import { Avatar, Button, Field, Modal, inputCls } from '../common/ui';
import { t } from '../../i18n';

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
    if (!name.trim()) return ui.error(t('channels.nameRequired'));
    setBusy(true);
    try {
      const { conversation } = await channelsApi.create({ name: name.trim(), description: description.trim() }, image);
      chat.upsertConversation(conversation);
      chat.openChat(conversation.id);
      ui.success(t('channels.created'));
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
      title={t("channels.newChannel")}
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
          <label className="relative cursor-pointer" title={t("channels.addIcon")}>
            <Avatar name={name || 'C'} src={preview} group={!preview} size={110} />
            <span className="absolute right-1 bottom-1 grid h-9 w-9 place-items-center rounded-full bg-brand text-white shadow">
              <Camera size={16} />
            </span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => setImage(e.target.files?.[0] || null)} />
          </label>
        </div>
        <Field label={t("channels.nameLabel")}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t("channels.namePlaceholder")} autoFocus className={inputCls} />
        </Field>
        <Field label={t("channels.description")} hint={t("channels.descriptionHint")}>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} placeholder={t("channels.descriptionPlaceholder")} className={`${inputCls} resize-none`} />
        </Field>
        <p className="text-sm text-ink-2">{t("channels.ownerNote")}</p>
      </div>
    </Modal>
  );
}
