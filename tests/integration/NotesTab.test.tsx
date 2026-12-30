import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { NotesTab } from "../../src/pages/CharacterSheet/NotesTab";
import type { NoteEntry } from "../../src/types/Character";
import { uiButtonRow } from "../../src/ui/styles/editableStyles";
import { fieldControlClass } from "../../src/ui/styles/fieldStyles";

function NotesWiring({ initial, editable = true }: { initial: NoteEntry[]; editable?: boolean }) {
  const [notes, setNotes] = useState<NoteEntry[]>(initial);
  return <NotesTab notes={notes} editable={editable} onSave={setNotes} />;
}

async function confirmTypedDelete(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByPlaceholderText("DELETE"), "DELETE");
  await user.click(screen.getByRole("button", { name: "Delete Permanently" }));
}

describe("NotesTab adding notes", () => {
  it("adds a note directly when there's no legacy text", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={[]} />);

    await user.click(screen.getByRole("button", { name: "Add Note" }));
    const dialog = screen.getByRole("dialog", { name: "Add Note" });
    const addButton = within(dialog).getByRole("button", { name: "Add Note" });
    expect(addButton).toBeDisabled();

    await user.type(screen.getByPlaceholderText("e.g. Session 12, Inquisitor Varn…"), "General");
    expect(addButton).toBeDisabled();

    await user.type(
      screen.getByPlaceholderText("What do you want to remember…"),
      "Some reminders."
    );
    expect(addButton).not.toBeDisabled();

    await user.click(addButton);
    expect(screen.getAllByText("General")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Some reminders.")[0]).toBeInTheDocument();
  });

  it("sorts entries newest-first", async () => {
    const entries: NoteEntry[] = [
      { id: "n1", title: "Older", text: "First one.", updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "n2", title: "Newer", text: "Second one.", updatedAt: "2026-06-01T00:00:00.000Z" },
    ];
    render(<NotesWiring initial={entries} />);

    const titles = screen.getAllByText(/Older|Newer/).map((el) => el.textContent);
    expect(titles.slice(0, entries.length)).toEqual(["Newer", "Older"]);
  });
});

describe("NotesTab optimistic add", () => {
  it("closes the add form straight away and asks for an optimistic save", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onSave = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    render(<NotesTab notes={[]} editable onSave={onSave} />);

    await user.click(screen.getByRole("button", { name: "Add Note" }));
    await user.type(screen.getByPlaceholderText("e.g. Session 12, Inquisitor Varn…"), "General");
    await user.type(
      screen.getByPlaceholderText("What do you want to remember…"),
      "Some reminders."
    );
    await user.click(
      within(screen.getByRole("dialog", { name: "Add Note" })).getByRole("button", {
        name: "Add Note",
      })
    );

    expect(onSave).toHaveBeenCalledWith(
      [expect.objectContaining({ title: "General", text: "Some reminders." })],
      { optimistic: true }
    );
    expect(screen.queryByRole("dialog", { name: "Add Note" })).not.toBeInTheDocument();

    await act(async () => finish());
  });
});

describe("NotesTab search", () => {
  function twoEntries(): NoteEntry[] {
    return [
      {
        id: "n1",
        title: "Session 12",
        text: "Found the relic in the vault.",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
      {
        id: "n2",
        title: "Inquisitor Varn",
        text: "Suspicious of the cult.",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];
  }

  it("filters by title match, case-insensitively", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={twoEntries()} />);

    await user.type(screen.getByPlaceholderText("Search notes…"), "varn");

    expect(screen.getAllByText("Inquisitor Varn")[0]).toBeInTheDocument();
    expect(screen.queryByText("Session 12")).not.toBeInTheDocument();
  });

  it("filters by body text match", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={twoEntries()} />);

    await user.type(screen.getByPlaceholderText("Search notes…"), "relic");

    expect(screen.getAllByText("Session 12")[0]).toBeInTheDocument();
    expect(screen.queryByText("Inquisitor Varn")).not.toBeInTheDocument();
  });

  it("shows a no-match message distinct from the empty state when a query matches nothing", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={twoEntries()} />);

    await user.type(screen.getByPlaceholderText("Search notes…"), "xyz");

    expect(screen.getByText("No notes match your search.")).toBeInTheDocument();
    expect(screen.queryByText("No notes yet.")).not.toBeInTheDocument();
  });

  it("shows the search box to read-only viewers too, but not the Add button", () => {
    render(<NotesWiring initial={twoEntries()} editable={false} />);

    expect(screen.getByPlaceholderText("Search notes…")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Note" })).not.toBeInTheDocument();
  });

  it("hides the search box entirely when there are no entries", () => {
    render(<NotesWiring initial={[]} />);
    expect(screen.queryByPlaceholderText("Search notes…")).not.toBeInTheDocument();
  });
});

describe("NotesTab editing and deleting", () => {
  function oneEntry(): NoteEntry[] {
    return [
      {
        id: "n1",
        title: "Session 12",
        text: "Found the relic.",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];
  }

  it("tapping the card itself opens a read view, not an editable form, even when editable", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={oneEntry()} />);

    await user.click(screen.getAllByRole("button", { name: "Open note Session 12" })[0]);

    const dialog = screen.getByRole("dialog", { name: "Session 12" });
    expect(within(dialog).getByText("Found the relic.")).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText("e.g. Session 12, Inquisitor Varn…")
    ).not.toBeInTheDocument();
  });

  it("puts the Edit button before Delete in the note row", () => {
    render(<NotesWiring initial={oneEntry()} />);
    const deleteButton = screen.getByRole("button", { name: "Delete Session 12" });
    const editButton = screen.getByRole("button", { name: "Edit Session 12" });
    expect(
      editButton.compareDocumentPosition(deleteButton) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("opens an entry for editing, pre-filled, and saves changes", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={oneEntry()} />);

    await user.click(screen.getByRole("button", { name: "Edit Session 12" }));
    const titleInput = screen.getByPlaceholderText("e.g. Session 12, Inquisitor Varn…");
    expect(titleInput).toHaveValue("Session 12");

    await user.clear(titleInput);
    await user.type(titleInput, "Session 12 (updated)");
    await user.click(screen.getByRole("button", { name: "Save Note" }));

    expect(screen.getAllByText("Session 12 (updated)")[0]).toBeInTheDocument();
  });

  it("opens a read-only view with no Save or Delete when not editable", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={oneEntry()} editable={false} />);

    await user.click(screen.getAllByRole("button", { name: "Open note Session 12" })[0]);

    const dialog = screen.getByRole("dialog", { name: "Session 12" });
    expect(within(dialog).getByText("Found the relic.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save Note" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Note" })).not.toBeInTheDocument();
  });

  it("arms a Delete confirmation and only deletes after confirming", async () => {
    const user = userEvent.setup();
    render(<NotesWiring initial={oneEntry()} />);

    await user.click(screen.getAllByRole("button", { name: "Delete Session 12" })[0]);
    expect(screen.getByRole("dialog", { name: "Delete Note" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "This permanently deletes Session 12 from this character. This cannot be undone."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Permanently" })).toBeDisabled();
    expect(screen.getAllByText("Session 12")[0]).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getAllByText("Session 12")[0]).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Delete Session 12" })[0]);
    await confirmTypedDelete(user);
    expect(screen.queryByText("Session 12")).not.toBeInTheDocument();
    expect(screen.getByText("No notes yet.")).toBeInTheDocument();
  });

  it("closes the edit form straight away and asks for an optimistic save", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onSave = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    render(<NotesTab notes={oneEntry()} editable onSave={onSave} />);

    await user.click(screen.getByRole("button", { name: "Edit Session 12" }));
    const titleInput = screen.getByPlaceholderText("e.g. Session 12, Inquisitor Varn…");
    await user.clear(titleInput);
    await user.type(titleInput, "Session 12 (updated)");
    await user.click(screen.getByRole("button", { name: "Save Note" }));

    expect(onSave).toHaveBeenCalledWith(
      [expect.objectContaining({ id: "n1", title: "Session 12 (updated)" })],
      { optimistic: true }
    );
    expect(screen.queryByRole("dialog", { name: "Edit Note" })).not.toBeInTheDocument();

    await act(async () => finish());
  });

  it("keeps the delete dialog pending until the save finishes", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onSave = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    render(<NotesTab notes={oneEntry()} editable onSave={onSave} />);

    await user.click(screen.getAllByRole("button", { name: "Delete Session 12" })[0]);
    await confirmTypedDelete(user);

    expect(onSave).toHaveBeenCalledWith([]);
    expect(screen.getByRole("dialog", { name: "Delete Note" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Deleting/ })).toBeDisabled();

    await act(async () => finish());
    expect(screen.queryByRole("dialog", { name: "Delete Note" })).not.toBeInTheDocument();
  });

  it("keeps the delete dialog open when deleting a note is refused", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(false);
    render(<NotesTab notes={oneEntry()} editable onSave={onSave} />);

    await user.click(screen.getAllByRole("button", { name: "Delete Session 12" })[0]);
    await confirmTypedDelete(user);

    await waitFor(() => expect(onSave).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog", { name: "Delete Note" })).toBeInTheDocument();
  });
});

describe("NotesTab search row", () => {
  it("lets the search box fill the row beside Add Note", () => {
    render(
      <NotesWiring
        initial={[{ id: "n1", title: "One", text: "", updatedAt: "2026-01-02T00:00:00.000Z" }]}
      />
    );

    const search = screen.getByPlaceholderText("Search notes…");
    expect(search).toHaveClass(
      ...fieldControlClass({ editable: true, softOutline: true, width: "fill" }).split(" ")
    );
    expect(search).not.toHaveClass("w-full", "w-40", "lg:w-56");
    expect(search.parentElement).toHaveClass(
      ...uiButtonRow.split(" "),
      "items-center",
      "justify-end"
    );
    expect(search.parentElement).toContainElement(screen.getByRole("button", { name: "Add Note" }));
  });

  it("keeps Add Note at the right when there is nothing to search", () => {
    render(<NotesWiring initial={[]} />);

    expect(screen.getByRole("button", { name: "Add Note" }).parentElement).toHaveClass(
      "justify-end"
    );
  });
});
