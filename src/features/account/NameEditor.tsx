import { useState } from 'react';
import { Button } from '@/components/Button';
import { Spinner } from '@/components/Spinner';
import { updateMe } from '@/api/clients';
import { ApiError } from '@/api/errors';
import type { ClientResponse } from '@/api/types';
import { errorMessage, strings } from '@/lib/strings';

interface NameEditorProps {
  client: ClientResponse;
  onUpdated: (client: ClientResponse) => void;
}

/**
 * Inline name editor with an optimistic write-through: `onUpdated` fires
 * immediately with the pending value (visible anywhere the session's client
 * is read), while the editor itself stays open with a spinner until the
 * request settles — closing on success, rolling back + showing an inline
 * error (editor stays open for retry) on failure.
 */
export function NameEditor({ client, onUpdated }: NameEditorProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(client.name ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit() {
    setValue(client.name ?? '');
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setError(null);
  }

  async function handleSave() {
    const trimmed = value.trim();
    if (!trimmed) {
      setError(strings.account.nameRequired);
      return;
    }
    const previous = client;
    setSaving(true);
    setError(null);
    onUpdated({ ...client, name: trimmed });
    try {
      const updated = await updateMe({ name: trimmed });
      onUpdated(updated);
      setEditing(false);
    } catch (err) {
      onUpdated(previous);
      setError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <p className="text-[0.85rem] text-text-soft">
        {strings.account.nameLabel}
      </p>
      {editing ? (
        <div className="mt-1.5 flex flex-col gap-2">
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={saving}
            maxLength={120}
            placeholder={strings.account.namePlaceholder}
            autoFocus
            className="vg-input"
          />
          {error && (
            <p role="alert" className="text-[0.8rem] text-reserved">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              variant="primary"
              disabled={saving}
              onClick={() => void handleSave()}
              className="flex items-center gap-2"
            >
              {saving && <Spinner size={1} />}
              {saving ? strings.account.nameSaving : strings.account.nameSave}
            </Button>
            <Button variant="ghost" disabled={saving} onClick={cancelEdit}>
              {strings.account.nameCancelEdit}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <p className="text-[0.98rem] font-bold text-text">
            {client.name || strings.account.nameEmptyHint}
          </p>
          <button
            type="button"
            onClick={startEdit}
            className="text-[0.82rem] text-accent-hover underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-hover"
          >
            {strings.account.nameEdit}
          </button>
        </div>
      )}
    </div>
  );
}
