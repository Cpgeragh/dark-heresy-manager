# Accessibility Test Checklist

Kept separate from `docs/manual-test-checklist.md` deliberately: that
document's own coverage notes carve accessibility testing out as its own
QA activity, since it needs a genuinely different testing mode (screen
reader on, keyboard only) rather than the click-through-and-verify-values
approach the functional checklist is built around.

## How to test this

Three separate passes, each with different tooling:

- **Screen reader pass.** Use a real screen reader (NVDA or VoiceOver, not
  a browser's accessibility-tree inspector alone) and navigate without
  looking at the screen. Confirm every control announces something
  meaningful: a name, a role, and current state where relevant (pressed,
  expanded, selected), and that toasts/live regions announce sensibly
  without reading out redundant symbols.
- **Keyboard-only pass.** Unplug the mouse. Tab through every interactive
  element on a page in a sensible order, confirm focus is always visible,
  and confirm every modal/drawer traps focus while open and returns it
  sensibly on close.
- **Contrast check.** Use a real contrast-checking tool (browser DevTools'
  own contrast ratio readout, or an extension) against the actual rendered
  colours, not the hex values in source: a semi-transparent background
  layered over another colour doesn't contrast-check the same as either
  colour alone.

## Known issues to specifically verify

Found by reading the source directly, not yet confirmed live: check these
first, they're the most likely places a screen reader will produce
confusing output:

- [ ] `RemoveEntryButton.tsx` owns character-entry trash actions: confirm each trigger
      announces `Remove [name]`, or `Delete [name]` for Notes, and opens a native dialog
      named `Remove [kind]` or `Delete [kind]`; Cancel and Close return focus sensibly,
      blocked removals expose their explanation without a confirm action, and separately
      focused information, equip, and removal controls never activate an expandable card.

- [ ] `PortraitUpload.tsx`'s uploaded image always uses `alt="Portrait"`
      regardless of which character it belongs to: on a page like
      Campaign Overview showing several characters' portraits
      at once, confirm whether this reads as ambiguous to a screen reader
      user versus naming the character.
- [ ] `PickerModal.tsx`'s search input (the shared search box every "Add X" reference
      picker in the app uses) has no `aria-label` and no associated `<label>`, relying
      only on `placeholder="Search…"`: confirm whether a screen reader announces
      anything meaningful when the field receives focus. If not, add an `aria-label`
      directly on the input.
- [ ] `OfflineIndicator.tsx`'s offline banner has no `role="status"` or `aria-live`:
      confirm whether a screen reader announces anything when connectivity drops,
      given the banner just appears/disappears with no live-region wiring.
- [ ] `SectionDrawer.tsx` (the app's only drawer surface)
      correctly sets `role="dialog"`, `aria-modal`, and `inert` when closed, but it does not
      move focus into the drawer on open, trap Tab while it's open, or restore focus
      to the trigger button on close: confirm with a keyboard-only pass whether Tab
      can leave the open drawer into the page behind it, unlike a modal via
      `ModalShell.tsx`'s native `<dialog>`, which gets all three behaviours from the
      browser automatically.
- [ ] `HeaderMessagesButton.tsx` puts the unread count in its accessible name
      ("Inbox, 3 unread"): confirm a screen reader announces it, and that nothing
      announces a change in the count while the button is not focused.
- [ ] `ChatInboxModal.tsx` is a native dialog: confirm focus moves in on open, Escape
      closes it, and the back arrow, the tabs and the Restore buttons have clear names.
- [ ] `MessageInput.tsx`'s message text field has no `aria-label` or associated
      `<label>`, only `placeholder="Message…"`: confirm whether a screen reader
      announces anything meaningful when the field receives focus.
- [ ] `AppHeader.tsx`'s kebab-menu trigger button has no `aria-expanded`,
      `aria-haspopup`, or `aria-controls`: confirm whether a screen reader user has
      any way to know the button opens a menu, or whether it's currently open.
- [ ] `PendingOverlay.tsx` is a `role="status"` layer labelled "Loading": confirm a
      screen reader announces it when it appears, that what it covers cannot be reached
      by keyboard while it is up, and that focus returns to the control that had it.
- [ ] `PartySection.tsx`'s Search input (DM's character list) and Character Name
      input both rely only on `placeholder` text with no `aria-label`/`<label>`.
- [ ] `CustomItemLibraryAdmin.tsx`'s category and status filter chips communicate the
      selected filter only through colour (`activeChip`/`inactiveChip`), with no
      `aria-pressed` on the underlying button.
- [ ] `BeginSessionForm.tsx` and `SessionForm.tsx`, used to begin, run, close and edit
      sessions, associate their Date, XP Awarded, Summary and DM Notes labels with their
      fields: confirm a screen reader announces each field by its label. The open session
      card is one tappable button named "Open session of" and the date, so confirm it is
      announced and that the trash icon button on it is reachable separately.

- [ ] `NotesTab.tsx`'s note-search input has no `aria-label` or associated `<label>`,
      only `placeholder="Search notes…"`: same gap as the other search boxes above,
      already has the Android-autofill fix applied but not an accessible name.
- [ ] Recurring pattern across several talent/trait/psychic acquisition screens: a
      `<label>` with no `htmlFor` sits above an `<input>` with no matching `id`, so the
      two are never programmatically associated, only visually adjacent. Confirmed in:
      `TalentAcquisitionModal.tsx` (the Sicarius Tutoring exotic-weapon-name field and
      the Rite of Pure Thought replacement-disorder field are unlabelled entirely,
      placeholder only; the Reformed Skin replacement-item fields have a visible label
      that isn't associated), `TalentPickerModal.tsx`'s manual-cost "XP Cost" field and
      both the numeric and free-text specialisation fields in the picker's detail
      screen, `WeaponTrainingTab.tsx`'s manual-train-cost field and the exotic-weapon
      "Weapon Name"/"XP Cost" fields, and `PsychicTab/CustomPowerForm.tsx` (Name,
      PT, Description all unassociated, plus the Discipline/Action/Range/Sustained
      group labels not connected to the button groups beneath them). Confirm whether a
      screen reader announces anything meaningful when focusing any of these fields:
      if not, each needs a real `id`/`htmlFor` pair (or `aria-label` where there's no
      visible label to associate).
- [ ] Recurring pattern, a second one: several toggle-button groups show which option
      is selected only through colour/border styling, with no `aria-pressed` on the
      buttons. Confirmed in `CustomItemLibraryAdmin.tsx`'s category/status filter chips
      and all four button groups in `PsychicTab/CustomPowerForm.tsx` (Discipline,
      Action, Range mode, Sustained). Confirm whether a screen reader announces
      selection state at all when tabbing through these; if not, each button needs
      `aria-pressed={selected}` to match the pattern already used correctly elsewhere
      in the app (e.g. `CareerStartingChoiceModal.tsx`, `WeaponTrainingTab.tsx`'s own
      weapon-group buttons).

- [ ] `weaponShared.tsx`'s `WeaponQualitySelector` has a "Qualities" label that is not
      programmatically connected to the button and input group it describes.
- [ ] `IntegratedWeaponPicker.tsx`, `MeleePicker.tsx`, and `RangedPicker.tsx` all share the
      same "Select weapon craftsmanship" button group (Poor/Common/Good/Best) with no
      `aria-pressed` on any of the buttons: a third location for the missing-toggle-state
      pattern already flagged for `CustomItemLibraryAdmin.tsx` and
      `PsychicTab/CustomPowerForm.tsx`.
- [ ] `RangedCard.tsx`'s alternate-weapon-profile switcher buttons have no
      `aria-pressed`/`aria-selected`, with selection shown by colour only.
- [ ] `MeleeCard.tsx` has the identical alternate-profile switcher gap as `RangedCard.tsx`
      (Melee/Pistol/per-profile buttons), no `aria-pressed`/`aria-selected`.

- [ ] `SkillsTab/AddSkillModal.tsx`'s "XP Cost" field (manual-cost confirmation screen, "Train
      {skill.name}") has a `<label>` with no `htmlFor` sitting above an `<input>` with no matching
      `id`: a further instance of the same unassociated-label pattern already flagged above.
- [ ] `SkillsTab/SkillRow.tsx`'s "XP Cost to upgrade {skill.name} to {nextTierAccess.level}" field
      (DM's manual-upgrade confirmation screen) has the identical unassociated `<label>`/`<input>`
      gap.

- [ ] `InsanityDisorderPicker.tsx` has two separate severity toggle-button groups showing the
      selected option only through colour/border styling, with no `aria-pressed`: the custom-disorder
      form's severity `Chip` group, and the reference-disorder "Choose Severity" screen's button
      group. A further instance of the missing-toggle-state pattern already flagged above.

## Per-section pass

One screen-reader-on + keyboard-only walkthrough per section below,
matching `docs/manual-test-checklist.md`'s own numbering so a finding here
can reference the same section a reader already knows. Sections 22-23 and
29 are lighter-touch (a banner, an install prompt, and cross-cutting logic
with no dedicated screen of its own): check what's actually visible on
screen for those rather than treating them as full pages. Sections 31-33
are excluded entirely: they're automated/deployment verification, not UI a
person navigates.

- [ ] 1. Vitals
- [ ] 2. Insanity
- [ ] 3. Corruption & Mutations
- [ ] 4. Characteristics
- [ ] 5. Skills
- [ ] 6. Talents
- [ ] 7. Weapon Training
- [ ] 8. Traits
- [ ] 9. Weapons
- [ ] 10. Armour
- [ ] 11. Cybernetics
- [ ] 12. Psychic Powers
- [ ] 13. Gear
- [ ] 14. Companions
- [ ] 15. Drugs
- [ ] 16. Experience
- [ ] 17. Notes
- [ ] 18. Background
- [ ] 19. Archeotech
- [ ] 20. Admin (DM only)
- [ ] 21. Custom Item Library
- [ ] 22. Offline & Account Sync (the offline banner)
- [ ] 23. PWA Install & Update (the splash/update screens)
- [ ] 24. Onboarding & First Launch
- [ ] 25. Dashboard
- [ ] 26. Campaign Overview
- [ ] 27. Messages
- [ ] 28. Settings & Device Linking
- [ ] 29. Cross-cutting permission boundaries (whatever's on screen when a boundary triggers, e.g. a read-only sheet)
- [ ] 30. Character Sheet Shell, Portrait & Navigation
