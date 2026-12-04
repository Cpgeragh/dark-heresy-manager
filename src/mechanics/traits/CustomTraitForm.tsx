// src/mechanics/traits/CustomTraitForm.tsx

import { useWakeServer } from "../../context/useServerWake";
import { CUSTOM_ITEM_FORM_JOBS } from "../../context/wakeJobs";
import { useRef, useState } from "react";
import {
  editableInputClass,
  editableTextareaClass,
  uiTwoColumnGrid,
  uiUnderLabel,
} from "../../ui/styles/editableStyles";
import { CustomFormSection } from "../../ui/forms/CustomFormSection";
import { CustomFormShell } from "../../ui/forms/CustomFormShell";
import { OriginSelector } from "../../ui/forms/OriginSelector";
import type { CustomItemOrigin } from "../../constants/customItems";
import { FormLabel } from "../../ui/forms/FormLabel";
import { ItemNotesField } from "../../ui/forms/ItemNotesField";
import type { CustomTraitData } from "../../types/CustomItems";

export function CustomTraitForm({
  title = "Custom Trait",
  submitLabel = "Add",
  initialTrait,
  onAdd,
  onCancel,
  saving = false,
}: {
  title?: string;
  submitLabel?: string;
  initialTrait?: CustomTraitData;
  onAdd: (trait: CustomTraitData) => void | Promise<void>;
  onCancel: () => void;
  saving?: boolean;
}) {
  useWakeServer(CUSTOM_ITEM_FORM_JOBS);
  const formScrollPositionRef = useRef(0);
  const [name, setName] = useState(initialTrait?.name ?? "");
  const [description, setDescription] = useState(initialTrait?.description ?? "");
  const [itemNotes, setItemNotes] = useState(initialTrait?.itemNotes ?? "");
  const [origin, setOrigin] = useState<"" | CustomItemOrigin>(
    initialTrait?.source === "Custom" || initialTrait?.source === "2nd Ed"
      ? initialTrait.source
      : ""
  );

  const canAdd = Boolean(name.trim()) && Boolean(description.trim()) && Boolean(origin);

  const addTrait = async () => {
    if (!canAdd || !origin) return;
    await onAdd({
      name: name.trim(),
      description: description.trim(),
      itemNotes: itemNotes.trim() || undefined,
      source: origin,
    });
  };

  return (
    <CustomFormShell
      title={title}
      scrollPositionRef={formScrollPositionRef}
      onClose={onCancel}
      canSubmit={canAdd}
      submitLabel={submitLabel}
      onSubmit={addTrait}
      saving={saving}
    >
      <CustomFormSection title="Identity">
        <div className={uiTwoColumnGrid}>
          <div className="col-span-2">
            <FormLabel htmlFor="custom-trait-name" required>
              Name
            </FormLabel>
            <input
              id="custom-trait-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Trait name..."
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </div>
      </CustomFormSection>

      <CustomFormSection title="Origin">
        <OriginSelector name="custom-trait-origin" value={origin} onChange={setOrigin} />
      </CustomFormSection>

      <CustomFormSection title="Rules">
        <div className={uiTwoColumnGrid}>
          <div className="col-span-2">
            <FormLabel htmlFor="custom-trait-rules" required>
              Rules Text
            </FormLabel>
            <textarea
              id="custom-trait-rules"
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What this trait does..."
              rows={4}
              className={`${editableTextareaClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <ItemNotesField idPrefix="custom-trait" value={itemNotes} onChange={setItemNotes} />
        </div>
      </CustomFormSection>
    </CustomFormShell>
  );
}
