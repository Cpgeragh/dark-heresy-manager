// src/pages/CharacterSheet/NotesTab.tsx

import { ScreenAddButton } from "../../ui/ScreenAction";
import { useEffect, useRef, useState } from "react";
import type { NoteEntry } from "../../types/Character";
import { CardOverlayButton } from "../../ui/buttons/CardOverlayButton";
import { EditButton } from "../../ui/buttons/EditButton";
import { DividedList, DividedListRow } from "../../ui/DividedList";
import { Divider } from "../../ui/Divider";
import { CustomFormShell } from "../../ui/forms/CustomFormShell";
import { SearchField } from "../../ui/forms/SearchField";
import { PickerBody, PickerModal } from "../../ui/pickers/PickerModal";
import { RemoveEntryButton } from "../../ui/RemoveEntryButton";
import { FormLabel } from "../../ui/forms/FormLabel";
import {
  editableInputClass,
  editableTextareaClass,
  uiOverlayItemNameHover,
  uiTextDescription,
  uiTextMeta,
  uiStackBody,
  uiButtonRow,
  uiUnderLabel,
} from "../../ui/styles/editableStyles";
import { uiLayerLocal } from "../../ui/styles/layerStyles";
import { CharacterEntryRowContent } from "../../ui/CharacterEntryRow";
import { createLocalId } from "../../utils/createLocalId";
import type { PatchOptions } from "../../hooks/useOptimisticOverlay";
import { EmptyListMessage } from "../../ui/EmptyListMessage";

interface NotesTabProps {
  notes: NoteEntry[];
  editable: boolean;
  onSave: (value: NoteEntry[], options?: PatchOptions) => void | Promise<boolean | void>;
}

const noteTextClass = `${uiTextDescription} [overflow-wrap:anywhere]`;

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
}

function NotePreview({ text }: { text: string }) {
  const previewRef = useRef<HTMLParagraphElement>(null);
  const [truncation, setTruncation] = useState<{ source: string; value: string } | null>(null);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;

    function measure() {
      if (!preview?.clientWidth) return;
      const { width, lineHeight } = getComputedStyle(preview);
      // Measure with the same wrapping and typography so the final three dots also fit.
      const probe = preview.cloneNode(false) as HTMLParagraphElement;
      probe.classList.remove("line-clamp-3");
      Object.assign(probe.style, { position: "absolute", visibility: "hidden", width });
      preview.after(probe);

      const maxHeight = Math.round(Number.parseFloat(lineHeight) * 3);
      probe.textContent = text;
      let shortened = null;

      if (probe.offsetHeight > maxHeight) {
        const characters =
          typeof Intl.Segmenter === "function"
            ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment)
            : Array.from(text);
        let lastFit = 0;
        let firstOverflow = characters.length;
        while (lastFit + 1 < firstOverflow) {
          const end = Math.floor((lastFit + firstOverflow) / 2);
          probe.textContent = `${characters.slice(0, end).join("").trimEnd()}...`;
          if (probe.offsetHeight <= maxHeight) {
            lastFit = end;
          } else {
            firstOverflow = end;
          }
        }
        shortened = {
          source: text,
          value: `${characters.slice(0, lastFit).join("").trimEnd()}...`,
        };
      }

      probe.remove();
      setTruncation(shortened);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(preview);
    document.fonts?.addEventListener("loadingdone", measure);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, [text]);

  return (
    <p ref={previewRef} className={`${noteTextClass} line-clamp-3 whitespace-pre-line`}>
      {truncation?.source === text ? truncation.value : text}
    </p>
  );
}

export function NotesTab({ notes, editable, onSave }: NotesTabProps) {
  const entries = notes;
  const sorted = [...entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"add" | "edit" | "view" | null>(null);
  const [activeEntry, setActiveEntry] = useState<NoteEntry | null>(null);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const formScrollPositionRef = useRef(0);

  const canSubmit = Boolean(title.trim()) && Boolean(text.trim());

  function openAdd() {
    setTitle("");
    setText("");
    setMode("add");
  }

  function openView(entry: NoteEntry) {
    setActiveEntry(entry);
    setMode("view");
  }

  function openEdit(entry: NoteEntry) {
    setActiveEntry(entry);
    setTitle(entry.title);
    setText(entry.text);
    setMode("edit");
  }

  function closeAll() {
    setMode(null);
    setActiveEntry(null);
  }

  function submitAdd() {
    if (!canSubmit) return;
    const now = new Date().toISOString();
    const newEntry: NoteEntry = {
      id: createLocalId("note"),
      title: title.trim(),
      text: text.trim(),
      updatedAt: now,
    };
    onSave([...entries, newEntry], { optimistic: true });
    closeAll();
  }

  function submitEdit() {
    if (!canSubmit || !activeEntry) return;
    onSave(
      entries.map((entry) =>
        entry.id === activeEntry.id
          ? {
              ...entry,
              title: title.trim(),
              text: text.trim(),
              updatedAt: new Date().toISOString(),
            }
          : entry
      ),
      { optimistic: true }
    );
    closeAll();
  }

  function deleteEntry(entry: NoteEntry) {
    return onSave(entries.filter((current) => current.id !== entry.id));
  }

  const normalisedQuery = query.trim().toLowerCase();
  const filtered = normalisedQuery
    ? sorted.filter(
        (entry) =>
          entry.title.toLowerCase().includes(normalisedQuery) ||
          entry.text.toLowerCase().includes(normalisedQuery)
      )
    : sorted;

  return (
    <div className={uiStackBody}>
      {(editable || entries.length > 0) && (
        <div className={`${uiButtonRow} items-center justify-end`}>
          {entries.length > 0 && (
            <SearchField
              name="notes-search"
              value={query}
              onValueChange={setQuery}
              placeholder="Search notes…"
              width="fill"
            />
          )}
          {editable && (
            <ScreenAddButton editable add="Add Note" view="Add Note" onClick={openAdd} />
          )}
        </div>
      )}

      {sorted.length === 0 ? (
        <EmptyListMessage flush>No notes yet.</EmptyListMessage>
      ) : filtered.length === 0 ? (
        <EmptyListMessage flush>No notes match your search.</EmptyListMessage>
      ) : (
        <DividedList
          as="ul"
          followsHeading={false}
          className="lg:grid lg:grid-cols-2 lg:items-start"
        >
          {filtered.map((entry) => {
            const date = formatDate(entry.updatedAt);
            return (
              <DividedListRow as="li" key={entry.id}>
                <CardOverlayButton
                  label={`Open note ${entry.title}`}
                  onClick={() => openView(entry)}
                />
                <CharacterEntryRowContent
                  interactive
                  name={entry.title}
                  nameClassName={uiOverlayItemNameHover}
                  beforeMetadata={entry.text.trim() && <Divider />}
                  metadata={<NotePreview text={entry.text} />}
                  afterMetadata={
                    date && (
                      <time className={`block ${uiTextMeta}`} dateTime={entry.updatedAt}>
                        {date}
                      </time>
                    )
                  }
                  actionsBeforeRemove
                  actions={
                    editable ? (
                      <EditButton
                        className={`pointer-events-auto relative ${uiLayerLocal}`}
                        label={`Edit ${entry.title}`}
                        title="Edit Note"
                        onClick={() => openEdit(entry)}
                      />
                    ) : undefined
                  }
                  removeAction={
                    editable ? (
                      <RemoveEntryButton
                        kind="Note"
                        name={entry.title}
                        verb="Delete"
                        onRemove={() => deleteEntry(entry)}
                      />
                    ) : undefined
                  }
                />
              </DividedListRow>
            );
          })}
        </DividedList>
      )}

      {(mode === "add" || mode === "edit") && (
        <CustomFormShell
          title={mode === "add" ? "Add Note" : "Edit Note"}
          scrollPositionRef={formScrollPositionRef}
          onClose={closeAll}
          canSubmit={canSubmit}
          submitLabel={mode === "add" ? "Add Note" : "Save Note"}
          onSubmit={mode === "add" ? submitAdd : submitEdit}
        >
          <div>
            <FormLabel htmlFor="note-title" required>
              Title
            </FormLabel>
            <input
              id="note-title"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Session 12, Inquisitor Varn…"
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <div>
            <FormLabel htmlFor="note-text" required>
              Note
            </FormLabel>
            <textarea
              id="note-text"
              required
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="What do you want to remember…"
              rows={10}
              className={`${editableTextareaClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </CustomFormShell>
      )}

      {mode === "view" && activeEntry && (
        <PickerModal
          title={activeEntry.title}
          query=""
          onQueryChange={() => undefined}
          onClose={closeAll}
          hideSearch
          isEmpty={false}
        >
          <PickerBody>
            <p className={`${noteTextClass} whitespace-break-spaces`}>{activeEntry.text}</p>
          </PickerBody>
        </PickerModal>
      )}
    </div>
  );
}
