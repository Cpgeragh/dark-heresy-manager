# Manual Test Checklist: Complete App

Thirty-four pages and cross-cutting sections, containing comprehensive checks. Every item
comes from reading the actual logic, not a generic "does it load" pass.
Check items off as you verify them; anything under **Watch for** is the
likeliest place a real bug hides. Coverage notes are at the bottom: read
those before assuming this is literally every file.

### How to use this checklist

For every section, test once as the DM and once as an owning player wherever both roles can reach it. Use a second plain-player browser profile for permission checks. Unless a check explicitly says otherwise, verify three things after every change: the screen updates immediately, the value still exists after leaving and returning, and a full browser refresh shows the same value. For destructive or account-level tests, use a disposable campaign and characters.

While you're on any page, it's worth trying a blank, negative, or huge value in one number field and a long or unusual string in one text field: that alone catches most broken-input bugs without needing to repeat it on every field on every page.

On an Android phone signed in to a Google account with a saved password, address and payment card, tap each input named in an **Autofill** item and look above the keyboard before typing. No row of key, card or address icons appears. An input that shows one needs a `name` attribute in addition to `autoComplete="off"`.

## 1. Vitals

Wounds and Fate Points: the combat-status header block.

### How to test this page

Use an editable character with Total Wounds above 5, Current Wounds in the middle of the range, and a known Toughness Bonus. Exercise every boundary by typing it directly where typing is allowed and by using the steppers. After each accepted change, leave Vitals, return, and refresh. For the Fatigue cross-check, change Toughness on Characteristics in a second tab and return to Vitals without reloading. The expected value or colour is stated in each checkbox below.

- [ ] Total Wounds field rejects 0, blank, and negative: only accepts 1+
- [ ] Current Wounds stepper won't go above Total Wounds
- [ ] Current Wounds turns red at 3 or below
- [ ] Critical Damage stepper has no upper limit; info icon shows the correct rules text
- [ ] Fatigue turns red and shows "Unconscious" exactly when it exceeds Toughness Bonus, not at or below it
- [ ] Fate Total accepts 0, rejects negative
- [ ] Fate Current stepper capped at Fate Total, turns red at exactly 0
- [ ] Combat Status is one box whose four values are split by thin lines, two by two on a phone and four across on a wider screen, and Fate Points is one box with a line between Total and Current; neither holds a box inside a box (`VitalsTab.tsx`)
- [ ] Type a Total Wounds or Total Fate Points lower than the current value and leave the box: the current value drops to match, counting any talent bonus; typing a two-digit total does not disturb the current value part way, and leaving a box without typing changes nothing
- [ ] Remove or change a talent so that the Wounds or Fate Point total falls below the current value, such as removing Sound Constitution: the current value falls with it (`vitalsTotals.ts`)
- [ ] **Autofill, Android:** Total Wounds, Total Fate Points and the typed number inside each Current Wounds, Critical Damage, Fatigue and Current Fate counter each show no autofill suggestion row above the keyboard (`VitalsTab.tsx`, `Stepper.tsx`)

**Watch for:** changing Toughness on the Characteristics page should move
where Fatigue turns red here: the threshold is read live, not cached.
Lowering Total Wounds below the current value should clamp Current Wounds
down with it.

## 2. Insanity

Insanity Points track, Degree of Madness, Temporary Trauma, and Disorders.

### How to test this page

Start at 0 and set Points to one below, exactly on, and one above every documented threshold. At each value compare the chip, bar, counters, and retirement state before moving on. Add one entry of each supported type, refresh, then remove it. For legacy coverage, open or import a fixture containing old free-text disorder notes before adding a structured disorder. Repeat the tab checks at a phone-width viewport using real touch input if possible.

- [ ] Points stepper 0-100; Degree chip and timeline bar move together and land on the right degree at each threshold
- [ ] "X pts until Trauma Test" and "X pts until [next Degree]" counters show the correct remaining distance and update live
- [ ] At the top of the track, the page switches to "Character retires from play" and hides the Status/Thresholds grid
- [ ] Add a Temporary Trauma from the picker: roll chip and rules text match the entry chosen
- [ ] The Escalate to [severity] button on a Disorder uses the same three responsive sizes as the Upgrade, Edit Rolls, and Wear buttons (`InsanityEntryLists.tsx`)
- [ ] Add a Disorder: severity chip colour and info text match its severity, type chip is correct
- [ ] Remove a Trauma and a Disorder: both arm a confirm step (`Remove [name] from this character?` with Remove/Cancel) instead of removing on the first tap; the list only updates after confirming
- [ ] Escalate a Disorder to its next severity tier: button reads "Escalate to Severe"/"Escalate to Acute" depending on current tier, arms its own confirm step ("Escalate [name] to [tier]?" with Escalate/Cancel) whose Escalate button shows waiting dots and keeps the window open until the save finishes, closing it only when the save succeeds, and the button disappears once already at the highest tier for that disorder (The Flesh is Weak has no Minor tier; Horrific Nightmares has no Acute tier)
- [ ] Editable mode shows an icon Add button beside Disorders and Temporary Trauma headers; read-only mode shows a View icon button instead, which opens the picker in browse-only mode: rows don't respond to clicks and there's no custom-add action
- [ ] Disorder/Trauma picker rows are boxed cards, matching Talents/Traits/Skills/Psychic
- [ ] Custom Disorder form requires Type, Name, Origin (Custom/2nd Ed), Severity, and Rules Text; custom Trauma form requires Name, Origin, and Rules Text: Add stays disabled until every required field is filled
- [ ] Once added, a custom disorder/trauma shows its Origin as a source chip on the entry
- [ ] Custom Disorder/Trauma form's "\* Required" hint stays visible even after every field is filled in, not just while incomplete
- [ ] On phone: swiping between Temporary Trauma and Disorders tabs works both directions
- [ ] **Autofill, Android:** the Insanity Points number, the picker search boxes, the custom Disorder and Trauma Name and Rules Text fields, and Disorder Notes or Legacy Disorder Notes each show no autofill suggestion row above the keyboard (`Stepper.tsx`, `PickerModal.tsx`, `InsanityDisorderPicker.tsx`, `InsanityTraumaPicker.tsx`, `InsanityEntryLists.tsx`)

**Watch for:** a character with old free-text disorder notes (from before the
structured picker existed) should still show that text, not silently lose it
when a new structured disorder is added.

## 3. Corruption & Mutations

Corruption Points track, Malignancies, Minor and Major Mutations.

### How to test this page

Use the same boundary method as Insanity: one below, on, and one above every threshold. Add a rollable and non-rollable entry, enter the minimum and maximum permitted physical roll values, refresh, and inspect Characteristics. Then remove each source and confirm only its own modifier disappears. Repeat the three groups on both phone and desktop layouts.

- [ ] Points stepper 0-100; Degree chip, timeline, and "pts until Malignancy Test" / "pts until [Degree]" all track correctly
- [ ] The Corruption Points stepper uses a slate tile with borderless red minus and plus buttons and a centre value that can be edited directly. Thin grey dividers separate the buttons from the value, with 8px of space above and below each line.
- [ ] At 0 points the degree chip is slate and reads **Untainted**, with “1 pt until Tainted” under Thresholds. At 1 point the chip turns blue and reads **Tainted**.
- [ ] The Malignancy Test info button is vertically centred beside its threshold text and opens the rules pop-up.
- [ ] Top of track shows "Character removed from play" and hides the Status/Thresholds grid
- [ ] Add a Malignancy that rolls a characteristic modifier: "Edit Rolls" button appears, entering values saves them
- [ ] A Malignancy with no rollable modifiers does _not_ show an "Edit Rolls" button
- [ ] A Malignancy or Mutation with rolled values shows its roll chip, source chip, and one chip per recorded characteristic adjustment in a single wrapping row. For Palsy, a roll of 5 shows **Agility: −5** while Edit Rolls still shows **5**. An unrecorded roll shows no adjustment chip, and the Edit Rolls button is extra small on a phone, taller from 640 pixels wide and larger from 768 pixels wide (`CorruptionEntryRow.tsx`).
- [ ] Add a Minor and a Major Mutation independently: they stay in separate groups, don't cross-contaminate
- [ ] On phone: three-way tab switch (Malignancies / Minor / Major) swipes correctly; on desktop, all three show side by side
- [ ] Editable mode shows an icon Add button beside each group header; read-only mode shows a View icon button instead, which opens the picker in browse-only mode: rows don't respond to clicks and there's no custom-add action
- [ ] Malignancy/Mutation picker rows are boxed cards, matching Talents/Traits/Skills/Psychic
- [ ] Custom Malignancy/Mutation form requires Name, Origin (Custom/2nd Ed), and Rules Text: Add stays disabled until all three are filled
- [ ] Once added, a custom malignancy/mutation shows its Origin as a source chip on the entry
- [ ] Custom Malignancy/Mutation form's "\* Required" hint stays visible even after every field is filled in, not just while incomplete
- [ ] Removing a Malignancy, Minor Mutation, or Major Mutation arms a confirm step (`Remove [name] from this character?` with Remove/Cancel) instead of removing on the first tap
- [ ] **Autofill, Android:** the Corruption Points number, the picker search boxes, the custom Malignancy and Mutation Name and Rules Text fields, the rolled value field in Edit Rolls, and Malignancy Notes or Legacy Malignancy Notes each show no autofill suggestion row above the keyboard (`Stepper.tsx`, `PickerModal.tsx`, `CorruptionMalignancyPicker.tsx`, `MutationPicker.tsx`, `RollModifierFields.tsx`, `CorruptionPanel.tsx`)

**Watch for:** this is the one page that writes to another page: a rolled
characteristic modifier here should appear as an adjustment badge on the
matching stat over on Characteristics. Check both directions: add a
modifier and see it appear, remove the malignancy and see it disappear.

## 4. Characteristics

The nine core stats, Characteristic Bonuses, and Movement.

### How to test this page

Record all nine starting values. For each characteristic, set a simple Base value, exercise all four Advance positions, and independently calculate the total and bonus. Use Agility values around a tens boundary to make movement changes obvious. Add positive and negative Corruption modifiers from named sources, including enough negative adjustment to cross the floor of 1. Test Enter, Escape, blur, refresh, phone carousel, and desktop grid separately.

- [ ] Each stat total = Base + Advances, displayed correctly as you edit either field
- [ ] A stat with a Corruption-sourced adjustment shows the (+N) / (−N) badge in the right colour, and the info icon lists every contributing source by name
- [ ] Push a stat's effective total below 1 with a large negative adjustment: it floors at 1, never shows 0 or negative
- [ ] Characteristic Bonuses (SB/TB/AB/etc.) are always stat ÷ 10 rounded down, and update the instant the stat changes
- [ ] Movement row (Half/Full/Charge/Run) recalculates from Agility Bonus correctly
- [ ] On phone: swipe carousel moves between all nine stats in order and wraps around at both ends; only the centred card is editable
- [ ] On desktop: all nine shown as a grid, all editable at once
- [ ] Each card has its name centred in the red heading capitals, the total under it, then a line, with **Base** and **Advances** side by side under their own headings; each cost reads as a number with **XP**, and no separate Total line shows
- [ ] Stats, Characteristic Bonuses and Movement each have the same gap under their heading
- [ ] With a mouse in a window narrower than 1024px, a red arrow stands at each side clear of the middle card, and each click slides one characteristic along, wrapping at both ends; a phone shows no arrows
- [ ] Advances are 4 click-to-fill pips, not 4 independent toggles: clicking pip 3 when only 1 is currently filled first opens **Upgrade Characteristic** with the combined XP cost for tiers 2-3, and only Confirm fills pips 1-3; clicking an already-filled pip opens **Downgrade Characteristic** with the combined refund for every removed tier, and only Confirm retracts to the selected level: Cancel/close changes nothing in both directions
- [ ] Typing a Base value, then pressing Escape before it's committed, reverts the field to its last saved value and clears any error state; pressing Enter commits immediately without needing to blur the field
- [ ] Movement's info icon holds the rules paragraph, the AB formula, and (only when a movement-affecting trait is active) a "Modifiers" list of what's contributing: none of this shows as plain text on the page itself, only inside the modal
- [ ] With multiple movement-affecting traits active at once (e.g. Size + Quadruped + Unnatural Speed), the multiplying/halving traits (Amorphous, Crawler, Quadruped) apply to the base Agility Bonus first, then Size's flat adjustment, then Unnatural Speed doubles the result last: confirm the displayed Half/Full/Charge/Run numbers reflect that order
- [ ] Movement's "Modifiers" list is alphabetical regardless of which order the traits were acquired in
- [ ] **Autofill, Android:** the Base value field on each characteristic card shows no autofill suggestion row above the keyboard (`CharacteristicField.tsx`)

**Watch for:** the adjustment badge and its information popup are driven by recorded modifier sources. Corruption entries and packaged Elite Advances must remain separate named sources.

## 5. Skills

Basic and Advanced Skills, grouped by category, with computed totals and
Talent-supplied adjustments.

### How to test this page

Use a disposable character. Record its Characteristics before starting. Test
one flat Basic Skill, one grouped Basic Skill, one flat Advanced Skill, and
one grouped Advanced Skill. Keep this character for the Talent cross-page
checks below. A fresh character owns no Skills: the complete rules catalogue
must still be available in the pickers, while only purchased or derived Skills
appear on the main page.

**Page, rules, and totals:**

- [ ] On a phone, the **Basic / Advanced** switch changes the visible section and a horizontal swipe changes it in the same direction
- [ ] The information button beside **Basic Skills** explains that an Untrained Basic Skill is attempted using half its governing Characteristic, rounded down
- [ ] The information button beside **Advanced Skills** explains that an Untrained Advanced Skill cannot be attempted; the number shown in its picker is the Total it will use after becoming Trained
- [ ] An Untrained Basic Skill is absent from the main Basic page and remains available through the appropriate picker; making it count as Basic changes how it can be attempted but does not, by itself, put the Untrained Skill on the main page
- [ ] An Untrained Advanced Skill is absent from the main Advanced page but is present in the Advanced picker with its future Trained Total
- [ ] On a fresh character, the main Basic and Advanced pages contain no independently owned Skills, but their pickers still contain the complete external Skill catalogue
- [ ] Training a Skill uses the full governing Characteristic; subsequent acquisitions/level changes produce **+10** and then **+20**
- [ ] The available levels stop at **Trained / +10 / +20**: there is no +30 tier
- [ ] Changing the governing Characteristic updates the Skill Total immediately
- [ ] A Corruption adjustment to that Characteristic also updates the Total, and the Characteristic and Skill pages agree
- [ ] Refresh the app and confirm the Skill levels and computed totals still agree with the saved Characteristic and Corruption entries

**Cards, groups, and pickers:**

- [ ] In Edit mode the section has a plus button; in View mode it has an eye button
- [ ] The main Skill picker closes with ×; a grouped category opened with a forward arrow closes with a back arrow
- [ ] Press and hold a selectable Skill or group card: only that card shows the pressed effect
- [ ] Repeat in View mode: cards may be opened for information but do not show selection feedback or add anything
- [ ] Search finds partial names regardless of capitalisation and ignores leading/trailing spaces
- [ ] General and single-entry categories appear as individual Skill cards
- [ ] Multi-entry categories such as Ciphers, Common Lore, Forbidden Lore, Performer, and Trade appear as grouped cards
- [ ] A group displays every Characteristic used by its children rather than incorrectly showing only one
- [ ] Open a group after scrolling down, press Back, and confirm the parent picker returns to the same scroll position
- [ ] Add one child from a group: only that Skill becomes Trained, appears on the main page, and disappears from the untrained picker; unpurchased siblings neither appear on the main page nor disappear from the picker with it
- [ ] Buy several Skills, refresh or reopen the character, and confirm every purchased tier remains present with its original XP cost and Rank attribution; the catalogue is not copied into the character as owned data
- [ ] Every grouped child is evaluated independently for ownership and current career/rank availability: one Common Lore child becoming available, being purchased, or being removed must not add, remove, or unlock its siblings
- [ ] The grouped picker stays open after adding while another valid child remains; add a second Skill without closing and reopening it, then confirm selecting the final valid child automatically returns to the parent picker instead of leaving an empty `No matches` screen
- [ ] Expand a picker card using its chevron: this previews its information without selecting it
- [ ] Owned Skill and Talent cards use the same padded character-entry row on phone and desktop: the name and information control sit at the upper left, actions share a wrapping upper-right area, one row of normal-size metadata chips sits below, and the labelled lines (Gained from, then Talent effects) follow the chips
- [ ] Each owned Skill combines its governing Characteristic and calculated value in one normal-size chip, such as `Per 31`, followed by its Basic or Advanced and training-level chips; there is no separate Total box
- [ ] Main-page Skill cards do not receive whole-card hover/pressed styling; only their actual controls respond, while selectable cards inside pickers retain the shared whole-card interaction feedback
- [ ] A Skill card has one information control containing both its rules and any generated effect details
- [ ] Every DM-only Skill Upgrade action uses the same red outline styling, including the manual-cost path; an owning player never sees the off-career manual-cost action
- [ ] Open the trash action on a **+20** Skill: the confirmation offers amber-outline **Downgrade to +10**, red-outline **Remove Skill**, and Cancel/close; downgrading removes only the latest level while removing the Skill removes every independent purchase
- [ ] Repeat at **+10**: the downgrade target is **Trained**; at **Trained**, no downgrade action is offered and Remove returns the Skill to Untrained and to the appropriate picker

**Talent-supplied Skill effects:**

- [ ] Add **Talented (Awareness)**: Awareness gains +10 and its card shows a labelled **Talent effects** line reading `Talented (Awareness) (Talent): +10`, in the same size and colours as the Gained from line
- [ ] Repeat Talented with a Skill that was not independently trained: the +10 is still shown, but Talented does not falsely record an extra Skill acquisition
- [ ] Add **Machinator Array**: Silent Move receives −10 and names Machinator Array as the source
- [ ] Add **Cult Briefing (Political)**: every Common Lore Skill counts as Basic while the Talent is owned, but an otherwise Untrained Common Lore Skill is not injected onto the main Skills page
- [ ] Every generated `counts as Basic` message includes the full affected Skill name and identifies the source type correctly: Homeworld effects say **Homeworld**, Talent effects say **Talent**, and Trait effects say **Trait** (for example Forge World, Cult Briefing, and Hagiography)
- [ ] With Tech-Use Untrained, add **Cult Briefing (Heretek)**: Tech-Use becomes Trained, cannot be removed as if independently purchased, and names the Talent source
- [ ] Independently train Tech-Use first, then add Cult Briefing (Heretek): the Skill does not gain another level and the redundant training source is not displayed
- [ ] Remove Cult Briefing (Heretek) from both preparations: a solely granted Tech-Use returns to Untrained, while independently trained Tech-Use remains Trained
- [ ] Add **Cult Briefing (Infestation)** and repeat the same solely-granted versus independently-trained check with Medicae
- [ ] Add **Sicarius Tutoring (Adept)**: Deceive uses Intelligence and names the source
- [ ] Add **Sicarius Tutoring (Tech-Priest)**: Inquiry uses Intelligence and names the source
- [ ] Add **Sicarius Tutoring (Arbitrator)**: Shadowing gains +10 from Talented (Shadowing)
- [ ] Add **Sicarius Tutoring (Assassin)**: Concealment gains +10 from Talented (Concealment)
- [ ] Remove each source Talent: only its derived effect disappears; independently purchased Skill levels remain unchanged

**Career-granted starting Skills:**

- [ ] Create a fresh character and pick Guardsman as Career: the starting-choice screen shows a Drive (Ground Vehicle)/Swim pick; once resolved, whichever was picked shows as Trained on Skills without spending any XP
- [ ] The Speak Language (Low Gothic) skill Guardsman always grants shows as Trained immediately, no choice screen needed for it
- [ ] A Career-, Talent-, Trait-, or Homeworld-granted Trained Skill spends no XP and creates no removable independent purchase; removing the source removes only the derived training
- [ ] Upgrade a freely granted Trained Skill to **+10**: only the paid **+10** tier increases Spent XP and appears on its source Rank card; the free Trained tier is never charged or listed as a purchase
- [ ] Downgrade that Skill from **+10**: the paid upgrade and its Rank-card entry disappear, while the source-derived Trained Skill remains without a Remove action
- [ ] Change Career away from Guardsman to a career with no starting-benefit data yet: the granted Skill reverts to Untrained
- [ ] Re-pick Guardsman after changing away: the choice screen appears again; picking differently this time updates which Skill is granted
- [ ] **Autofill, Android:** the Skills picker search box, the XP Cost field on the manual cost screen and the manual upgrade cost field on an owned Skill each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `AddSkillModal.tsx`, `SkillRow.tsx`)

## 6. Talents

Regular and Faith Talents, including ranked purchases, specialised choices,
Psychic selections, granted entries, and acquisition effects that update other
parts of the character.

### How to test this page

Use a disposable character and record its Wounds, Fate, Insanity,
Characteristics, Skills, Disciplines, Weapon Training, Traits, cybernetics,
integrated weapons, and Archeotech before starting. The rare acquisition tests
below deliberately change several of those pages.

**Page, cards, and navigation:**

- [ ] On a phone, **Talents / Faith Talents** switches sections and a horizontal swipe changes the section in the same direction
- [ ] Edit mode uses plus buttons and View mode uses eye buttons
- [ ] The main picker closes with ×; every secondary screen opened with a forward arrow returns with a back arrow
- [ ] Press and hold a selectable card: only that card shows the pressed effect; View mode does not show selection feedback
- [ ] Search is case-insensitive and ignores leading/trailing spaces
- [ ] Talent, Faith Talent and Trait picker cards are closed cards with the name and information button; opening one shows the source, XP cost and Owned chips and the Prerequisites line, and no card shows a forward arrow, even when choosing it opens a list of choices
- [ ] Prerequisites are informational: the app displays them but does not silently enforce them
- [ ] The picker stays open after adding a Talent; finite Talents disappear while repeatable Talents remain
- [ ] Enter and back out of a choice/acquisition screen: it returns to the still-open Talent picker at the same scroll position
- [ ] Complete a repeatable or multi-choice screen: the selected option disappears, the same choice screen remains open while another valid option exists, and selecting its final valid option automatically returns to the still-open Talent picker
- [ ] Complete a single-purchase choice or an acquisition screen: it returns to the still-open Talent picker at the same scroll position and the now-unavailable Talent is absent
- [ ] From the **All** list of the Elite Talents pop-up, complete a manual-cost purchase belonging to a choice-based Talent: if choices remain, it returns to that same refreshed choice screen rather than the main or rank-filtered picker
- [ ] All six Weapon Training entries are absent: Basic, Heavy, Melee, Pistol, Thrown, and Exotic Weapon Training
- [ ] Every normal Talent removal uses a two-step **Remove / Cancel** confirmation
- [ ] Refresh after several additions and removals and confirm the same cards, ranks, choices, and sources remain
- [ ] Any acquisition screen showing a "\* Required" hint keeps it visible even once every required field is filled, not just while incomplete

**Ranked Talents:**

- [ ] Add **Sound Constitution** three times: its picker chip progresses through `Owned: 1`, `Owned: 2`, and `Owned: 3`, while the page shows one `Sound Constitution (3)` card
- [ ] Sound Constitution remains in the picker indefinitely and each purchase adds exactly +1 maximum Wound
- [ ] Open the Wounds adjustment information: the source is listed as Sound Constitution with its total rank
- [ ] Remove the ranked card once: only one purchase is removed, the card becomes `(2)`, and maximum Wounds fall by one
- [ ] Add **Power Well** repeatedly: it remains available, aggregates into one numbered card, and confirmed removal removes one purchase at a time
- [ ] Add **The Flesh is Weak** four times: its picker status progresses from `Owned: 1/4` to `Owned: 4/4`, and one card progresses from rank (1) to rank (4)
- [ ] At rank 4 The Flesh is Weak disappears from the picker; removing one purchase lowers it to rank 3 and makes it available again
- [ ] Traits shows one read-only **Machine (rank)** grant and Armour receives the same number of Misc AP at every location
- [ ] Give the character Natural Armour and at least one location with a bionic bonus as well: **Misc Bonuses** lists Natural Armour, The Flesh is Weak, and Bionic as separate lines, while the location total contains their combined value

**Fixed repeatable choices:**

- [ ] **Peer** offers exactly: Academics, Adeptus Arbites, Adeptus Mechanicus, Administratum, Astropaths, Ecclesiarchy, Feral Worlders, Government, Hivers, Inquisition, Middle Classes, Military, Nobility, The Insane, Underworld, Void Born, and Workers
- [ ] **Good Reputation** offers exactly: Administratum, Ecclesiarchy, Imperial Guard, Imperial Navy, Inquisition, and Underworld
- [ ] **Heightened Senses** offers exactly: Sight, Sound, Smell, Taste, and Touch
- [ ] **Mechadendrite Use** offers exactly: Gun, Manipulator, Medicae, Optical, and Utility
- [ ] **Resistance** offers exactly: Cold, Fear, Heat, Poisons, Psychic Powers, Insanity, and Toxins
- [ ] **Two-Weapon Wielder** offers exactly: Melee and Ballistic
- [ ] **Talented** uses the current Skills reference catalogue rather than an unrelated hand-written list
- [ ] Buy one choice: the Talent displays as one normal named card, for example `Resistance (Fear)`, while its choice picker remains open if another valid option exists
- [ ] In that still-open choice picker, the owned choice is absent and cannot be duplicated with different capitalisation
- [ ] Buy a second choice without returning to the main picker: the entries become one expandable parent with separately listed children
- [ ] Expand and collapse the parent, then remove one child: only that purchase is removed and the surviving child returns to a normal card when only one remains
- [ ] Exhaust every finite option: the whole Talent disappears from the Add Talent picker

**Single-purchase fixed choices:**

- [ ] **Discipline Focus** and **Psychic Supremacy** each offer Biomancy, Divination, Pyromancy, Telekinetics, and Telepathy
- [ ] **Cult Briefing** offers Political, Heretek, Pleasure, Infestation, Blood, and Culture
- [ ] **Sicarius Tutoring** offers Adept, Arbitrator, Assassin, Battle Sister, Cleric, Guardsman, Imperial Psyker, Scum, and Tech-Priest
- [ ] After choosing one option, the choice screen returns to the main Talent picker and the entire single-purchase Talent disappears rather than offering the remaining choices as separate purchases

**Hatred and open text:**

- [ ] Hatred offers Criminals, Cult (specific), Daemons, Xeno (specific), Psykers, Heretics, and Mutants
- [ ] Each ordinary Hatred choice can be selected only once
- [ ] Cult (specific) requires a non-blank cult name and displays `Hatred (Cult: name)`
- [ ] Xeno (specific) requires a non-blank xeno name and displays `Hatred (Xeno: name)`
- [ ] Distinct Cult and Xeno names can be added repeatedly; duplicates differing only by spaces or capitalisation are rejected
- [ ] Multiple Hatred purchases group into one expandable parent with individually removable children
- [ ] Hatred remains available after every ordinary fixed choice is owned because Cult and Xeno are open-ended
- [ ] Reformed Skin requires non-blank replacement text and rejects a duplicate replacement case-insensitively
- [ ] One Reformed Skin is a normal named card; two or more form an expandable group with individually removable children

**Psychic purchase records:**

- [ ] Add **Minor Psychic Power** and **Psychic Power** on Talents: no actual power is chosen here
- [ ] Their Talent cards and picker cards show `Owned: N`; they do not show availability
- [ ] Add several purchases: each Add creates one selection and the Talent remains available
- [ ] Remove an unused purchase: Remove/Cancel confirmation appears and only one purchase is removed
- [ ] Link every purchase to powers on Psychic, then tap the Talent trash button: **Cannot Remove Talent** explains that its linked Psychic powers must be removed first
- [ ] The warning appears only after tapping trash; it is not permanently printed on the Talent card
- [ ] Remove a linked power on Psychic, return here, and confirm the released Talent purchase can now be removed

**Simple permanent and granted effects:**

- [ ] Add **Chem Geld**: Insanity displays exactly +1 and its adjustment popup names Chem Geld
- [ ] Add **Machinator Array**: Strength and Toughness gain +10; Agility and Fellowship lose 5; each adjustment popup names Machinator Array
- [ ] The Machinator Array information also states the −10 Silent Move penalty and inability to swim; only the numeric Characteristic/Skill effects are calculated by the app
- [ ] Add **Touched by the Fates**, confirm the displayed half-Willpower-Bonus value, and verify Vitals sets total Fate to that recorded value
- [ ] Change Willpower afterwards: the already recorded Touched by the Fates value does not silently recalculate
- [ ] Add **The Power Within**: a read-only `Resistance (Psychic Powers)` card appears with a `Gained from` line reading `The Power Within (Talent)` below its chips
- [ ] Add **Purity of Flesh**: a read-only `Gift of Purity` card appears and cannot be removed independently
- [ ] If an independently purchased Talent duplicates a calculated grant, only one visible card is shown; removing the independent copy reveals the still-active granted card

**Cult Briefing acquisition routes:**

- [ ] Political makes every Common Lore count as Basic while owned
- [ ] Heretek requires a granted augmetic and one of Autosanguine, Logis Implant, Orthoproxy, or Technical Knock; Tech-Use also becomes Trained when it was Untrained
- [ ] A Heretek augmetic that requires a body location cannot be completed until a valid location is chosen
- [ ] Choosing Concealed Weapon Bionic requires an existing Bionic Arm and an eligible unmodified pistol or one-handed melee weapon; readable errors appear when either is missing
- [ ] Completing Concealed Weapon Bionic installs the augmetic and links the selected weapon; removing Cult Briefing removes that granted augmetic and clears the weapon link
- [ ] Pleasure grants +5 Fellowship and requires Chem Geld or Decadence
- [ ] Infestation trains Medicae and displays a read-only Hardy grant
- [ ] Blood requires one of Melee Weapon Training (Primitive, Chain, Shock, or Power) and displays a read-only Frenzy grant
- [ ] Culture excludes the character's current Home World and adds all Traits from the selected other Home World as read-only, source-labelled entries
- [ ] For Heretek, Pleasure, and Blood, an already-owned reward remains selectable with an Owned marker so acquisition can still be completed
- [ ] Selecting an already-owned reward records the source without displaying a duplicate card or advancing the independently owned Talent
- [ ] Remove each Cult Briefing Talent: derived Characteristics, Skills, grants, Traits, Weapon Training, and augmetics disappear, but independently owned copies remain
- [ ] If Chem Geld is both independently owned and granted through Pleasure, Insanity still gains only +1

**Sicarius Tutoring acquisition routes:**

- [ ] Adept makes Deceive use Intelligence
- [ ] Arbitrator grants read-only Talented (Shadowing) and the +10 appears on Skills
- [ ] Assassin grants read-only Talented (Concealment) and the +10 appears on Skills
- [ ] Battle Sister grants read-only Swift Attack
- [ ] Cleric grants read-only Disturbing Voice
- [ ] Guardsman requires a non-blank Exotic Weapon name and adds it to Weapon Training
- [ ] Imperial Psyker adds exactly +1 maximum Wound and names Sicarius Tutoring as the source
- [ ] Scum requires one Peer group; an already-owned group remains selectable without creating a duplicate visible Peer card
- [ ] Tech-Priest makes Inquiry use Intelligence
- [ ] Removing Sicarius Tutoring removes only these derived benefits and leaves independently purchased copies unchanged

**Psy Rating acquisition:**

- [ ] Psy Rating 1 and 2 record the current Willpower Bonus and each grants Minor selections equal to half that Bonus, rounded up
- [ ] Psy Rating 3 requires a previously unknown Discipline, activates it on Psychic, grants one power from it, and grants the same rounded-up Minor selection count
- [ ] For Psy Rating 4, the Known Discipline route grants the rounded-up number of Major and Minor selections; the New Discipline route grants one Major selection and no Minor selections
- [ ] For Psy Rating 5, the Known Discipline route grants the rounded-up number of Major selections; the New Discipline route grants one Major selection
- [ ] For Psy Rating 6, the Known Discipline route grants the rounded-up number of Major and Minor selections; the New Discipline route grants one Major selection
- [ ] A Known Discipline picker contains only active Disciplines; a New Discipline picker excludes every active Discipline
- [ ] Acquisition clearly displays the recorded Willpower Bonus and the resulting Minor/Major selection counts before confirmation
- [ ] Later Willpower changes do not retroactively change selections already recorded by an owned Psy Rating Talent
- [ ] Psychic displays the highest owned Psy Rating, not the most recently purchased one
- [ ] A Psy Rating Talent with linked powers cannot be removed; tapping trash opens the same Cannot Remove warning used for Psychic purchase Talents
- [ ] After removing linked powers, removing the Talent removes a Discipline only if that purchase introduced it and no other remaining Psy Rating Talent also introduced it

**Purity of Flesh and Reformed Skin:**

- [ ] Prepare normal cybernetics, a custom implant, integrated ranged and melee weapons, a cybernetic/integrated Archeotech item, and a Mechadendrite
- [ ] The Purity acquisition inventory lists every removable item, including custom items, and does not require a manually entered bionic count
- [ ] Fate Points Gained is calculated automatically as one per two qualifying removals, rounded down
- [ ] Mechadendrites are removed but marked as not qualifying for Fate
- [ ] Mark no life-critical items and complete acquisition: all listed items are removed, concealed-weapon links are cleared, and no Toughness/Wound loss is applied
- [ ] Repeat on a fresh character with a long inventory; search the Life-Critical Removals picker, select several items, press Back/Done, and confirm the selection count remains
- [ ] With life-critical removals selected, Permanent Toughness Loss offers only 1-5 and Wounds Lost is exactly 1 regardless of how many items were marked
- [ ] Continue to the Reformed Skin stage: every marked item requires its own non-blank replacement before completion
- [ ] Completion creates one source-noted Reformed Skin entry for every life-critical removal
- [ ] A later Reformed Skin purchase asks whether its cause is Purity of Flesh or Critical Damage
- [ ] Choosing Purity removes all Fate Points gained by that Purity purchase; additional Purity-related replacements do not subtract the same Fate again
- [ ] Choosing Critical Damage leaves Purity Fate unchanged
- [ ] Remove Purity of Flesh: one **Manage Talent** pop-up offers **Remove and restore recorded changes**, **Remove Talent**, and **Cancel**
- [ ] Remove and restore returns recorded implants, integrated weapons, Archeotech, and concealed-weapon links without duplicating items already present
- [ ] Remove Talent leaves the removed inventory removed while all calculated Talent effects disappear
- [ ] A Talent removal that the server refuses leaves the pop-up open and the Talent on the character

**Rite of Pure Thought:**

- [ ] The acquisition lists the character's structured Mental Disorders and requires confirmation that the GM reviewed the changes
- [ ] Every disorder selected for removal requires a non-blank replacement name
- [ ] Each replacement retains the removed disorder's severity and is identified as its replacement
- [ ] Removing Rite of Pure Thought offers the same restore or remove choice in one pop-up: restore brings back the recorded original disorders, while Remove Talent leaves the replacements in place

**Faith Talents and read-only mode:**

- [ ] Faith Talents share one alphabetical list and show the correct **General / Emperor's Sign / Emperor's Mercy / Emperor's Wrath** chip
- [ ] The Faith picker stays open after an addition and removes the now-owned non-repeatable Talent
- [ ] Faith Talent removal uses Remove/Cancel and removes only the chosen entry
- [ ] In View mode, Talent and Faith pickers remain searchable and information popups work, but cards do not add, remove, or show selection feedback

**Career-granted starting Talents:**

- [ ] On the same Guardsman starting-choice screen used for Skills, resolve the two Talent "or" choices: the picked Talents (e.g. Pistol Training) show as owned Talent cards without spending XP
- [ ] Melee Weapon Training (Primitive) and Basic Weapon Training (Las), the two fixed Guardsman Talent grants, appear automatically with no choice needed
- [ ] A granted Pistol/Basic/Melee Weapon Training talent does **not** get its own card here: check Weapon Training instead, its button there is already active and locked, matching how Skill at Arms already works
- [ ] **Autofill, Android:** the Talent picker search box, the XP Cost field on an All list purchase, the specialisation and choice value fields, the Exotic weapon name field, the replacement limb, organ or system field and the replacement disorder field each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `TalentPickerModal.tsx`, `TalentAcquisitionModal.tsx`)

## 7. Weapon Training

Weapon-group training pills cover five fixed categories: Basic, Heavy, Melee, Pistol and Thrown. The Exotic Weapon Training section also offers specialisations unlocked by the character's active Career tables. The DM can add off-Career Exotic Training as bonus training. Purchases use the same career and rank XP accounting as Characteristics, Skills, Talents and Traits.

### How to test this page

Use a character with Career and Rank cost data, such as a Guardsman, and test as both the owning player and the DM. Record spent XP before starting, train a fixed pill, purchase an available Exotic pill and add a DM bonus specialisation. Refresh and confirm that the pill or chip state and XP total persist. Remove each purchase and confirm that XP falls by its recorded cost. Use a Mechanicus Secutor at Enginseer for the five Secutor choices. Find at least one fixed pill that is on the Career table but not yet unlocked to test the Locked path as both a player and the DM.

**Fixed weapon groups:**

- [ ] An Unlocked pill (real cost exists for this career/rank, not yet owned) pulses with a coloured glow matching its group's hue, and shows hover feedback
- [ ] Tapping an Unlocked pill opens "Train [group] ([weapon]) for [cost] XP?" with Train/Cancel; Cancel changes nothing
- [ ] Confirming Train makes the pill Owned (solid-fill colour, no glow) and increases spent XP by exactly that cost
- [ ] An Owned, non-granted pill is clickable and shows the same hover feedback as an Unlocked one; tapping it opens "Remove [group] ([weapon])?" with Remove/Cancel
- [ ] Confirming Remove drops the pill back to Locked or Unlocked (whichever is correct for this rank) and spent XP falls by the same amount it cost; Cancel changes nothing
- [ ] A Locked pill (not on this career's table, or not yet reached at this rank) is disabled for a player: no hover, no click, cursor shows not-allowed
- [ ] As DM, that same Locked pill is clickable and opens "XP Cost to train [group] ([weapon])" with a blank numeric field, a Train button disabled until a value is entered, and 0 accepted as a valid cost
- [ ] A DM's manually-costed purchase records the exact entered cost against spent XP, not a table cost
- [ ] A pill granted by a Talent, Trait, or Career effect shows Owned styling but is always disabled (no hover, no click), and the group shows a caption below it: "Granted by a Talent, Trait, or Career effect: [weapon, weapon, ...]" listing every granted weapon in that group by name
- [ ] Changing Career or Rank updates which pills are Unlocked vs Locked live, without needing a refresh
- [ ] On a phone-width viewport, pills wrap onto multiple lines within their group without clipping or overlapping

**Exotic Weapon Training:**

- [ ] An unlocked career-table specialisation pulses with the fuchsia glow and shows its printed XP cost to assistive technology
- [ ] Tapping an unlocked specialisation opens "Train Exotic Weapon Training ([name]) for [cost] XP?" with Train and Cancel actions
- [ ] Confirming Train makes the specialisation an owned solid-fill chip, records the source Career rank and increases spent XP by the printed cost
- [ ] A Mechanicus Secutor at Enginseer is offered Breacher for 200 XP, Shock Blaster for 200 XP, Graviton Gun for 300 XP, Needle Pistol for 300 XP and Rad-Cleanser for 300 XP
- [ ] A Metallican Gunslinger is offered only pistol-compatible career-table Exotic Training
- [ ] An owned or Talent-granted specialisation is not also shown as an available purchase
- [ ] Owned exotic weapons show as solid-fill chips with just the weapon name: no cost shown on the chip itself
- [ ] Tapping an owned exotic chip opens "Remove [name]?" with Remove/Cancel; confirming removes it and drops spent XP by that weapon's recorded cost
- [ ] In read-only mode, owned exotic chips are disabled: no hover, no click
- [ ] A weapon granted by a Talent (e.g. Sicarius Tutoring) shows the same solid-fill chip style but is always disabled and not independently removable
- [ ] As DM, a dashed-border hammer button with a continuously moving outline sits at the end of the row and is labelled "Add Exotic Weapon Training" for screen readers
- [ ] A player never sees the hammer button, whatever the character's career and rank
- [ ] As DM, tapping the hammer button opens the Exotic Training specialisation picker, followed by the XP Cost form, with no slot choice screen
- [ ] Adding an exotic weapon as DM records the typed cost and increases spent XP by exactly that cost, whatever the career and rank
- [ ] No slot limit applies: the DM can add any number of exotic weapons
- [ ] **Autofill, Android:** the two XP Cost fields each show no autofill suggestion row above the keyboard (`WeaponTrainingTab.tsx`)

**Watch for:** the granted-exotic caption is still hardcoded to read "Granted by
Sicarius Tutoring (Guardsman)" rather than naming whatever Talent/specialisation
actually granted it, unlike the fixed groups' generic wording above. This is
accurate today because Sicarius Tutoring is the only real source of a granted
Exotic Weapon: it's a known gap, not a new bug, so don't file it as one unless
a second granting source has been added since this was written.

## 8. Traits

Creature and character Traits, added from the shared reference list. Uses
the exact same picker component as Talents (§6), including specialisation
handling: the same three specialisation checks from §6 apply here for any
trait that has one (e.g. Unnatural Characteristic).

### How to test this page

Use a disposable character. Test ordinary, fixed-choice, numeric, repeatable,
and acquisition-based Traits, refreshing after each group. Keep Characteristics,
Skills, Insanity, Armour, Cybernetics, Talents, and Weapon Training available for
cross-checking permanent effects and their named sources.

- [ ] Add and remove an ordinary Trait; removal uses the same Remove/Cancel confirmation as Talents
- [ ] In view-only mode, picker rows do not activate; in edit mode, each pressed row alone shows the shared touch feedback
- [ ] Secondary choice screens use a forward arrow to enter and a back arrow to return, preserving the parent picker position; after a purchase they remain open only while another valid choice exists
- [ ] Fear uses the four labelled ratings; Size uses Minuscule through Massive; selecting either Trait's one permitted choice automatically returns to the main Trait picker and removes that entire Trait from it
- [ ] Natural Armour accepts digits only and requires 1+; Machine accepts only 1-5; Burrower, Flyer, Hoverer, and Unnatural Senses require a positive whole-number speed/range
- [ ] Unnatural Characteristic's choice screen remains open after a selection, keeps every repeatable Characteristic available, and updates that option's **Owned: N** immediately; on the main page, different Characteristics group under one expandable card and deleting one acquisition lowers only its count by one
- [ ] Add 10+ mixed Traits: two natural-height columns remain aligned without stretched cards, blank gaps, overlap, or clipping
- [ ] Natural Armour and Armour Plating add named Misc AP sources; only the strongest Machine value applies, including Machine granted by The Flesh is Weak
- [ ] Multiple Arms, Labourer Build, Fit For Purpose, Superior Origins, Soul-bound, and Sanctioning changes appear on the affected Characteristic with the Trait named as the source; removal reverses them
- [ ] Size, Amorphous, Crawler, Quadruped, and Unnatural Speed update movement correctly; Unnatural Agility does not multiply movement; Burrow/Fly/Hover speeds appear as separate modes
- [ ] Wary shows +1 Initiative; relevant Homeworld Traits update Basic/Trained Skill use and modifiers with named Trait sources
- [ ] Soul-bound requires the bound entity and one permanent consequence; test Insanity, blindness, Characteristic loss, and mutation routes, including required rolls/text and removal reversal
- [ ] Blank Slate requires exactly three Common Lore, Forbidden Lore, Scholastic Lore, or Trade Skills; all three count as Trained and gain +10, and removal restores their independent state
- [ ] Sanctioned Psyker requires one of all 13 source-table results plus the 3d10 age increase; check an Insanity result, both +3 Characteristic results, Reconstructed Skull, Throne Wed/Chem Geld, and Optical Rupture/Common Cybernetic Senses
- [ ] Choosing Imperial Psyker records Sanctioned Psyker as a read-only Career Trait; changing Career removes its derived effects and any Optical Rupture implant without touching independent copies
- [ ] Choosing Tech-Priest shows Mechanicus Implants as a read-only Career Trait and lists all six granted implants on Cybernetics
- [ ] Skin of Iron Rank 1 installs one Common cybernetic; Ranks 3, 5, and 7 each allow a new Common cybernetic or an existing implant upgrade to Good; the card shows **Owned: N/4**, disappears at four, and deleting the latest grant removes/restores only that grant
- [ ] Homeworld Traits appear read-only on Traits. Noble Born records its extra Peer group; Schola records both weapon groups; Mind Cleansed records 3-7 starting Insanity; changing Homeworld removes the old derived effects without removing independent copies
- [ ] Cult Briefing (Culture) collects the selected Homeworld's required choices and grants the same read-only Traits, Talent/Weapon Training effects, and named sources
- [ ] Description popups include the audited details for Burrower, Possession, Soul-bound, Stuff of Nightmares, Unnatural Characteristic, Unnatural Senses, and Mechanicus Implants
- [ ] Opening the Sanctioning side-effect picker shows a Rules button on every result with its full sourcebook effect text, before you've picked one
- [ ] Picking a Sanctioning result shows its name and roll range on the Sanctioning Effect tile below Career on Background. The info button beside the effect name opens its effect text, including in read-only view. The same rules text appears in the Sanctioned Psyker card's Notes on Traits in its own "Roll Results" section.
- [ ] Add Sanctioned Psyker directly on this page, then separately select Imperial Psyker as Career: only one Sanctioned Psyker card is shown (the career-derived one); changing Career away from Imperial Psyker afterwards brings back the manually-added copy rather than losing it. The same check applies to Machine when both The Flesh is Weak and an independent Machine trait are present
- [ ] With that same manual-plus-career-derived Sanctioned Psyker duplicate present, confirm its Sanctioning side-effect (whatever it rolled: an Insanity Points gain or a Characteristic change) only applies once on Characteristics/Insanity, not twice, even though only one card is visible
- [ ] Custom trait creation: Name, Rules Text, and Origin (Custom/2nd Ed) are all required before Add enables; the saved rules text and Origin both actually appear on the character's own card afterwards, not just in the library definition
- [ ] Custom trait creation and publishing: see §21, Custom Item Library
- [ ] Custom trait creation's and every Trait acquisition screen's (Soul-bound, Sanctioning, Blank Slate, etc.) "\* Required" hint stays visible once all fields are filled, not just while incomplete
- [ ] **Autofill, Android:** the Trait picker search box, the custom Trait Name and Rules Text fields, the Soul-bound entity, roll and mutation fields, and the Sanctioning roll and age fields each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomTraitForm.tsx`, `TraitAcquisitionModal.tsx`)

## 9. Weapons

Ranged, Melee, Grenades, and Shields: four sub-categories under one tab,
plus a shared equip-slot system that limits how much can be readied at once.
This page is much bigger than it looks; go through it deliberately.

### How to test this page

Use a disposable character and create a small labelled test inventory: one normal ranged weapon, one Heavy weapon, one one-handed melee weapon, one Two-Handed weapon, one shield, three grenade types, a clip-fed weapon, a loose-ammunition weapon, and a multi-magazine weapon. Record slot use and ammunition before every action. Work through equip limits first, then grenades, firing/reloading, alternate profiles, upgrades, cybernetic links, and finally custom forms. Refresh after each group and cross-check Armour, Archeotech, and Cybernetics where links exist.

**Card headers and Rules lines (Ranged, Melee, Grenade, Shield, Archeotech weapon, Archeotech shield, and Cybernetic weapon):**

- [ ] On every owned card, closed or open, the trash button sits first among the header buttons with the Equip button after it and the expand chevron last; the Cybernetic weapon card has no trash or Equip button, only the chevron
- [ ] The info icon beside each card name is always shown and holds the description, saying "No description recorded." when empty; Grenade, Shield, and Archeotech weapon descriptions no longer sit in the `Rules` line
- [ ] Every card has a `Rules` line showing its rules behind an icon or "-" when empty: Ranged and Melee show the Concealed Weapon Bionic rules, the Cybernetic weapon shows its implant's notes, and Grenade, Shield, and Archeotech cards show "-" until rules text exists
- [ ] Card names are medium weight and wrap instead of being cut off, including a long Grenade name, and there is no extra gap above the chips in any card header

**Removing weapons, upgrades, and ammo:**

- [ ] Removing a Ranged weapon, Melee weapon, Grenade, Shield, Archeotech weapon, or Archeotech shield opens a `Remove [kind]` pop-up asking `Remove [name] from this character?` with Remove and Cancel, and Cancel changes nothing
- [ ] After Remove is pressed the button shows waiting dots, the card stays until the save finishes, and the pop-up closes only when the save succeeds; if the save is refused or fails, for example with the network switched off, the pop-up stays open and the card stays
- [ ] Removing a weapon upgrade or an ammo type asks first in the same way, and an ammo type no longer removes on the first tap

**Equip slots (this applies across Ranged, Melee, and Shields together):**

- [ ] You can equip up to 4 slots' worth of gear in total: confirm the app actually stops you at the limit rather than just visually suggesting one
- [ ] A **Heavy**-class ranged weapon takes up 2 slots, not 1: equipping one leaves only 2 slots for everything else
- [ ] A **Two-Handed** melee weapon likewise takes 2 slots
- [ ] Every other ranged/melee weapon and every shield takes exactly 1 slot
- [ ] Equipping a 5th slot's worth of gear is blocked (or the oldest/another item is unequipped, whichever the app actually does: confirm which, don't assume)
- [ ] Stowing an equipped item frees its slot(s) back up immediately

**Grenades: a separate, independent limit:**

- [ ] Up to 2 _distinct grenade types_ can be equipped/readied at once, independent of the weapon slot count above (confirm equipping grenades doesn't consume weapon slots)
- [ ] Quantity of a single grenade type is not capped, only the count of different types readied at once
- [ ] A grenade or mine added via Archeotech counts toward this same 2-type limit
- [ ] Equip a grenade/mine type with quantity above 3: a second, read-only "stowed" card appears showing the overflow amount (quantity − 3); confirm the two numbers read sensibly together and don't look like the same grenades are being counted twice

**Ranged and Melee:**

- [ ] Add a weapon that tracks ammo by clip (spare clips + partial rounds) and one that tracks loose rounds: both count down correctly on fire/reload
- [ ] Switching the loaded ammo type on a weapon updates its displayed Damage/Special Rules to match that ammo
- [ ] A weapon with an alternate fire profile (e.g. Puritan-14 or Spectre's shotgun mode) shows correct, separate stats for each mode
- [ ] Fitting a weapon upgrade changes the weapon's effective weight/stats where the upgrade says it should, and un-fitting it reverts cleanly
- [ ] A weapon linked to an installed Concealed Weapon Bionic (from Cybernetics) shows that link correctly on its card
- [ ] Integrated Weapons come from their own separate curated list (not "any weapon flagged integrated"): confirm the Integrated Weapon picker only ever offers the weapons actually meant to be mountable, and craftsmanship is chosen at add time same as everything else
- [ ] In the Ranged, Melee, Grenade, and Shield pickers, every weapon is a card that starts closed with its name, information icon, and class or type chips, tapping the card chooses it, the chevron opens it without choosing it, and a custom weapon shows its status badge on the name with no Custom chip
- [ ] Opening a Grenade or Shield in its picker shows the stat chips, the Qualities line, and the Rules line, with the description behind the information icon, and a Grenade shows no Qty row
- [ ] In the Integrated Weapon picker, every ranged and melee weapon, reference or custom, is a closed card with an Integrated chip, tapping a reference weapon opens the craftsmanship screen, tapping a custom one adds it, and an opened melee card shows the right Total for the character's Strength bonus
- [ ] An installed integrated ranged, melee, or Archeotech weapon is always on the character: the Weapons tab always lists it as equipped, even if it was unequipped before, with no Equip, Unequip, or Remove button, and it takes no weapon slot
- [ ] A weapon granted directly by a cybernetic implant (e.g. a Ballistic Mechadendrite's built-in gun) shows as a distinct, **read-only** pink-bordered card with "Gained From [implant name]": it has no remove/equip controls of its own and should not consume a weapon slot, its craftsmanship follows the parent implant's

**Shields:**

- [ ] Add and equip a shield: it occupies a slot the same as a one-handed weapon
- [ ] Shields have their own required AP field on the custom form, separate from Damage: this is the shield's block/parry AP, confirm it's not being added into the character's worn Armour AP total anywhere (it shouldn't be, they're unrelated systems)
- [ ] Custom shield creation and publishing: see §21

**Custom weapon/grenade/shield forms (Ranged, Melee, Grenade, Shield each have their own):**

- [ ] Rate of Fire input (Single/Semi-Auto/Full-Auto, e.g. "S/2/–") is parsed and re-displayed correctly for a few different combinations
- [ ] Damage entered as dice notation (e.g. "1d10+3") plus a damage type (I/R/E/X) round-trips correctly, including editing an existing custom weapon and seeing the same values pre-filled
- [ ] Reload entered as an amount + type (e.g. "2 Full") parses and re-displays correctly, and the special-case values ("Full", "Special", "—") all work
- [ ] Custom weapon/grenade/shield creation and publishing: see §21, Custom Item Library
- [ ] Custom weapon/grenade/shield forms' "\* Required" hint stays visible once all fields are filled, not just while incomplete
- [ ] **Autofill, Android:** the picker search boxes, every field in the custom Ranged, Melee, Grenade and Shield forms, the ammo name field, the upgrade Value field and every typed quantity each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomRangedForm.tsx`, `CustomMeleeForm.tsx`, `CustomGrenadeForm.tsx`, `CustomShieldForm.tsx`, `AmmoPicker.tsx`, `weaponShared.tsx`, `QuantityControl.tsx`)

**Watch for:** weapons with a fixed number of internal magazine slots (e.g.
Panoptic, Spectre): confirm each magazine tracks its own rounds
independently.

## 10. Armour

Worn armour, upgrades, and Force Fields.

### How to test this page

Add the five named armour fixtures and inspect their picker summaries before adding them. After adding, compare every per-location AP value, total weight, value, resistance, and craftsmanship state with the reference data. Fit and remove upgrades, activate fields in sequence, change spare cells, refresh, and then inspect Armour values from another linked page such as Cybernetics. Use a fresh custom item for the publishing lifecycle rather than modifying reference data.

- [ ] Selenite Void Suit, Boarding Armour, Hospitaller Carapace, Sororitas Powered Armour, and Ork Mega Armour all show a real per-location AP breakdown (e.g. "3 (Head 4)"), not an asterisk. Check this on **both** the equipped-piece card and in the "Add Armour" picker list, both surfaces need to show the real breakdown.
- [ ] On every Armour piece, Force field, Archeotech armour and Archeotech force field row the trash button comes first and the info icon beside the name is always shown; the Armour piece and Force field icons say "No description recorded."
- [ ] Wear, Stow, Activate and Deactivate use the Equip button look and sizes, with the green outline when worn or active; on a read-only sheet a worn or active piece shows a small `Worn` or `Active` chip and no button
- [ ] Every Armour piece, Force field and Archeotech row has Qualities (where it has any), `Rules` and `Craftsmanship` lines written the same way, each showing "-" when empty
- [ ] The lines on an Armour piece and a Force field run Craftsmanship, Qualities, then Rules, the Upgrades section or the Spare Cells stepper sits below them, and the Location or PR box shares one chip row with the weight, value, availability, and source chips (`PieceRow.tsx`, `ForceFieldRow.tsx`)
- [ ] The Remove pop-up is titled `Remove Armour Piece` on an Armour piece and `Remove Force Field` on a Force field
- [ ] Removing an Armour piece, Force field, Archeotech armour, Archeotech force field, or an upgrade asks `Remove [name] from this character?` with Remove and Cancel, shows waiting dots until the save finishes, and keeps the pop-up open and the item in place if the save is refused
- [ ] Fit the Impellor upgrade to a Selenite Void Suit: weight chip becomes 25 kg (20 base + 5), not 20 kg next to a separate "+5"
- [ ] The Impellor upgrade is only offered on the Selenite Void Suit: not on any carapace or power armour piece
- [ ] Hexagramatic Wards is only offered on carapace/power armour, and applying it changes that piece's stated resistances correctly
- [ ] Only one Force Field can be Active at a time: activating a second one deactivates the first
- [ ] Refractor Field shows a Spare Cells counter that goes up/down and persists; Amulet of Warding and Rosarius do not show one
- [ ] Craftsmanship (Poor/Common/Good/Best) is chosen at the moment you add a piece, both for worn armour and Force Fields: confirm the default is Common and cycling afterwards updates AP/weight/value where the rules say it should
- [ ] Custom armour and custom Force Field creation and publishing: see §21
- [ ] Custom armour and Force Field forms' "\* Required" hint stays visible once all fields are filled, not just while incomplete
- [ ] **Autofill, Android:** the picker search boxes and the Name, Protection Rating, AP, Weight, Cost, Description and Rules fields on the custom armour and Force Field form each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomPieceForm.tsx`)

## 11. Cybernetics

Implants, bionics, and the Concealed Weapon Bionic install flow.

### How to test this page

Use a character with enough funds/context to install the Concealed Weapon Bionic at Poor, Common, and Good craftsmanship, recording cost and availability at each quality. Add one common-only implant, one Good-only Mechadendrite, and one location-assigned bionic. Refresh after installation, then cross-check granted weapons on Weapons and Toughness contributions on Armour before removing the parent implant.

- [ ] On every Implant and Archeotech implant row the trash button comes first, the info icon beside the name is always shown (saying "No description recorded." when empty), a `Rules` line shows the item rules behind its icon or "-", and a `Gained from` line reads `[source] ([type])` for a granted implant
- [ ] The lines on an Implant run Craftsmanship, Rules, then Gained from, and the pink Linked chips of a Concealed Weapon Bionic sit below them (`ImplantRow.tsx`)
- [ ] Removing an Implant or Archeotech implant asks `Remove [name] from this character?`, shows waiting dots, and saves the implant and any Concealed Weapon Bionic link together, so a refused save leaves the implant, the link, and the pop-up as they were
- [ ] An integrated ranged, melee, or Archeotech weapon in the Integrated Weapons section has a trash button, asks `Remove [name] from this character?` in the same way, keeps the pop-up open if the save is refused, and has no Equip or Unequip button because it is always on
- [ ] Install a Concealed Weapon Bionic at Good craftsmanship: cost shows 750 Thrones _and_ availability shows Rare (not Scarce)
- [ ] Install the same at Poor and Common: cost changes (150 / 300) but availability stays Scarce at both
- [ ] An installed implant shows its craftsmanship as plain text on a labelled `Craftsmanship` line with an info icon, and it is not clickable; to change it, remove the implant and install it again at the other craftsmanship
- [ ] Most other implants have **no craftsmanship choice at all** (only Common exists for them): confirm those show no Craftsmanship line
- [ ] Mechadendrites specifically are locked to **Good** craftsmanship only, never Common/Poor/Best
- [ ] For the handful of other implants that _do_ list Poor/Common/Good text, installing at each quality still only changes cost, not availability: confirm the new availability logic from §11's first item didn't leak onto them
- [ ] A bionic implant assigned a body location shows up as a Toughness Bonus contribution on the relevant Armour location
- [ ] Custom implant form's "\* Required" hint stays visible once all fields are filled, not just while incomplete

**Tech-Priest Mechanicus Implants and assign-cost fixes:**

- [ ] Pick Tech-Priest as Career (Background): Electro-Graft, Electoo Inductors, Respirator Unit, Cyber-Mantle, Potentia Coil, and Cranial Circuitry all appear on Cybernetics automatically, none showing a cost, rarity, or Quality badge
- [ ] Change Career away from Tech-Priest: all six disappear from Cybernetics
- [ ] Open the "Add Cybernetic" picker on any character (not just Tech-Priest) and find one of the six by name: it shows "Adeptus Mechanicus Only" as its rarity chip and no cost chip, with the row's small text reading "Cost assigned on add"
- [ ] Pick one of the six from that picker: it asks only for a cost, not a rarity (rarity's already fixed), and skips the craftsmanship-quality step entirely, going to the weight step once the cost is confirmed
- [ ] For an existing implant that's missing **both** cost and rarity (e.g. Landrian Revealer), the row still reads "Cost and availability assigned on add" and the assign screen still asks for both
- [ ] For Karrikian Lock-Arm specifically (no real quality data, but does need a body location): confirm it still goes through the location step and still ends up forced to Common craftsmanship, this one's deliberately unchanged
- [ ] **Autofill, Android:** the Cybernetics picker search box, the Name, Cost, Description and Rules fields on the custom implant form and the GM-assigned Cost (Thrones) field each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomImplantForm.tsx`, `AssignedItemMetaFields.tsx`)
- [ ] The Cybernetics section is named `Implants`, with an `Add implant` button (`View implants` when read-only) and the empty message `No implants.`
- [ ] A cybernetic added from the picker, the custom form, or the campaign library, and a custom or library Archeotech item typed Cybernetic, is dimmed and shows an `Install` button; pressing it shows `Uninstall`, and a viewer sees an `Installed` chip only while it is installed (`ImplantRow.tsx`, `ArcheotechImplantRow.tsx`)
- [ ] A cybernetic that is not installed gives no +2 bonus on the Armour tab, is missing from the Purity of Flesh removal list, and is not offered as a Bionic Arm for a Concealed Weapon Bionic
- [ ] Picking any implant except the Concealed Weapon Bionic ends on a weight step with a `Weight (kg)` box and an `Add` button; typing 3 shows a `3 kg` chip on the implant row, leaving it blank shows a `0 kg` chip, and `Back` returns to the craftsmanship step, or to the list for an implant with no craftsmanship step
- [ ] The custom implant form has a `Weight` field beside `Installation`; the weight typed there, or `0 kg` when it is left blank, shows on the implant row and in the picker row once the implant is in the campaign library
- [ ] Saving a custom implant that has a weight, for example `3`, adds it to the campaign library as a draft without an error, and it keeps its `3 kg` weight after the page is reloaded (`CustomImplantForm.tsx`, `customItemValidation.ts`)
- [ ] Taking Purity of Flesh removes only installed cybernetics and leaves the others on the character, and removing the talent restores what it removed
- [ ] The Concealed Weapon Bionic has no Install button and starts installed, and a cybernetic given by a Talent, Trait, Career, or Homeworld has both an Install button and a Remove button

## 12. Psychic Powers

Minor and Major powers, Talent and Psy Rating selections, read-only Disciplines,
manual linking, filters, and custom power creation.

### How to test this page

Use the same disposable character from Talents. First test with no Psychic
purchase or Psy Rating Talent, then prepare several Minor Psychic Power,
Psychic Power, and Psy Rating selections without spending them.

**Power card header:**

- [ ] On every owned power card the trash button sits in the closed header, before the chevron, and the information window shows the power name as its heading, saying "No description recorded." when the power has no description

**Header and read-only status:**

- [ ] Psy Rating has no input on this page and equals the highest owned `Psy Rating N` Talent
- [ ] The Psy Rating information button opens the rules for that exact rating
- [ ] Biomancy, Divination, Pyromancy, Telekinetics, and Telepathy are read-only status chips: tapping them cannot activate or deactivate a Discipline
- [ ] A Discipline introduced by a Psy Rating Talent appears bright; unknown Disciplines are visibly dimmer
- [ ] Minor and Major sections each have a plus button in Edit mode and an eye button in View mode
- [ ] An `Available: N` chip appears below the matching Minor/Major heading only while at least one Talent or Psy Rating selection remains
- [ ] The heading count equals unused Psychic Talent purchases plus unused Psy Rating selections for that section
- [ ] Refresh and confirm Psy Rating, Disciplines, availability, powers, and links remain unchanged

**Add-route menu and navigation:**

- [ ] When matching selections exist, pressing plus first opens a route menu rather than immediately adding a power
- [ ] The route menu shows **Use Minor Psychic Power/Psychic Power selection** only when that matching Talent purchase is available
- [ ] It shows **Use Psy Rating Selection** only when that kind of selection is available
- [ ] It always offers **Add independent Minor/Major power**, labelled `No selection used`
- [ ] Talent availability uses the amber chip; Psy Rating availability uses the indigo chip; the independent route uses a neutral chip
- [ ] Each route card has a forward arrow and visible pressed feedback on only the touched card
- [ ] A power picker entered through a route returns to the route menu with a back arrow
- [ ] Discipline and source filters opened with forward arrows return with back arrows
- [ ] A custom form entered from a power picker returns to that picker with Back
- [ ] After returning from any secondary screen, the previous picker retains its search, filters, and scroll position
- [ ] The main picker closes with × only when it was opened directly; secondary screens use Back

**Minor Psychic Power and Psychic Power Talent selections:**

- [ ] Prepare two unused Minor Psychic Power purchases: the Minor heading says Available: 2 and the Talent route says Available: 2
- [ ] Choose the Talent route and add two different Minor powers consecutively without choosing the route again
- [ ] After the first addition, the picker stays open and availability falls to 1
- [ ] After the second addition, the app returns to the route menu, the exhausted Talent route disappears, and no independent power is added accidentally
- [ ] Each linked power has a chip naming **Minor Psychic Power**, while Talents still shows the owned purchase records
- [ ] Repeat with two Psychic Power purchases in Major Powers; each linked power names **Psychic Power**
- [ ] A Minor purchase cannot link a Major power and a Major purchase cannot link a Minor power
- [ ] Remove one linked power using Remove/Cancel confirmation: the power disappears, its Talent purchase remains, and availability returns by one

**Psy Rating selections:**

- [ ] Prepare a Psy Rating grant with several selections: the route shows the full remaining count
- [ ] Choose the Psy Rating route and add powers consecutively until that particular grant is exhausted
- [ ] Every linked power has a chip naming the exact source, for example `Psy Rating 4`, rather than a generic Psy Rating label
- [ ] When the final selection is used, the app returns to the route menu instead of silently entering another route
- [ ] If several Psy Rating Talents were purchased before choosing powers, selections are consumed in purchase order and each power receives the corresponding Talent chip
- [ ] A Major Psy Rating selection only displays powers from the Discipline recorded on that Talent
- [ ] A custom Major power created through that route has its required Discipline fixed to the same value
- [ ] Removing a linked power releases one selection back to the correct Psy Rating Talent

**Independent powers and manual assignment:**

- [ ] Add an independent power while both other selection types are available: neither availability count changes and the card has no selection-source chip
- [ ] Expand an unlinked power: when compatible selections exist, the appropriate **Use … selection** actions appear
- [ ] Assign it to a Psychic Talent purchase: the correct chip appears and availability falls by one
- [ ] On another unlinked power, use a compatible Psy Rating selection: the exact Psy Rating chip appears and availability falls by one
- [ ] Once a power has either link, the other assignment action is unavailable; one power cannot consume two selections
- [ ] A selection already used by one power cannot be assigned to another power
- [ ] A Major power from the wrong Discipline cannot consume a Discipline-specific Psy Rating selection

**Power picker:**

- [ ] The Minor picker contains only Minor powers, has a Source filter, and does not show an unnecessary Discipline filter
- [ ] The Major picker contains only Major powers and its Discipline and Source filters can be combined
- [ ] Search is case-insensitive and owned power names disappear from the available list
- [ ] Adding an ordinary independent power keeps the picker open so another can be added
- [ ] Press and hold a selectable power card: only that card shows the pressed effect
- [ ] In View mode, search, filters, expansion, and information remain usable, but there is no pressed selection feedback and nothing can be added or linked
- [ ] Power cards show source, Discipline, selection source where applicable, PT, Action, Range, Sustained, and the complete rules text
- [ ] Remove asks for confirmation; Cancel preserves the power and Remove removes only that power

**Custom powers and campaign library:**

- [ ] Attempt to create a custom power while signed out: the app explains that sign-in is required rather than losing the form silently
- [ ] Name is required and rejects an existing reference, character, or campaign power even when only capitalisation or surrounding spaces differ
- [ ] Major Discipline is required unless a Psy Rating route has already fixed it; Minor powers are fixed to Minor
- [ ] PT is required and accepts only a positive whole number
- [ ] Action is required and allows Half Action or Full Action
- [ ] Metres requires a positive whole number; km radius allows a positive value with at most one decimal place; You and Unlimited require no number
- [ ] Sustained Yes/No and Origin Custom/2nd Ed are each required
- [ ] Optional description text saves and reappears in the information popup
- [ ] A valid custom power is added as a campaign draft and remains attached to the character after refresh
- [ ] Edit the custom power: the form is pre-filled and saving updates that character power rather than creating a duplicate
- [ ] A custom power shows its status badge next to its name, in the Add Psychic Power picker and on the Psychic tab
- [ ] Standard reference powers have no Edit control; Custom and 2nd Ed powers have the permitted definition controls
- [ ] As DM, publish a draft, select the published power from the campaign library on another eligible character, update all copies, and archive it; existing character copies remain readable while the archived definition disappears from add pickers
- [ ] **Autofill, Android:** the power picker search box and the Power name, numeric and Rules text fields on the custom power form each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomPowerForm.tsx`)

## 13. Gear

General equipment, split into Items and Consumables.

### How to test this page

Add one fixed-price item, one variable-price item, one normal consumable, and Lumenmould. Search with full names, partial names, mixed case, and no-result text in both tabs. Exercise quantities around 0 and through several increments, refresh, then remove the entries. Complete the custom-item lifecycle with a uniquely named disposable item.

- [ ] Items / Consumables tabs both list, add, and remove correctly
- [ ] On a wide screen, one grey line runs between the Items and Consumables columns (`uiDesktopColumnDivider`)
- [ ] Consumables carry their own quantity control (e.g. doses of Panimune): confirm it increments/decrements and doesn't get confused with a plain gear item's lack of quantity
- [ ] On every Gear item and Consumable row the trash button comes first among the action buttons, the info icon beside the name is always shown (saying "No description recorded." when empty), and a "Rules" line sits below the chips showing "-" until the item has rules text
- [ ] The Remove pop-up is titled `Remove Gear Item` on a Gear item and `Remove Consumable` on a Consumable
- [ ] Removing a Gear item or a Consumable asks `Remove [name] from this character?` with Remove and Cancel, shows waiting dots until the save finishes, and keeps the pop-up open and the row in place if the save is refused
- [ ] The Consumable quantity control sits on the right of the row with no "Qty" label, after the trash button, at the same size as the Drug quantity control
- [ ] A granted Gear item shows a `Gained from` line reading `[source] (type)` below its chips, and no trash button
- [ ] Search finds items by partial name in both sections
- [ ] An item with a listed "Varies" price (Cognomen, Cilice) shows a "Cost assigned on add" note directly in the picker list, then prompts for a manually entered cost and rarity before it can actually be added
- [ ] Lumenmould specifically (no fixed listed price) shows the same note and prompt
- [ ] The Forgery Kit (set cost and rarity, weight "Varies") opens an `Assigned Weight` pop-up with a required `Weight (kg)` box only, and `Add to Inventory` stays disabled until a weight is typed
- [ ] The Cilice opens an `Assigned Cost and Weight` pop-up with required `Cost (Thrones)` and `Weight (kg)` boxes, and `Add to Inventory` stays disabled until both are filled
- [ ] The Cylinder (priced 20+) and Kataline Malmsey (priced 10,000+) show "₮ 20+" and "₮ 10,000+" with the note "Cost assigned on add", open an `Assigned Cost` pop-up when picked, refuse a cost below the minimum with the message under the box, accept the minimum itself, and the owned card then shows the entered cost with no plus sign (`GearPicker.tsx`, `ConsumablePicker.tsx`)
- [ ] A Forgery Kit or Cilice added with a weight shows that weight, for example `2 kg`, on the Gear tab, and never the word `Varies`
- [ ] Custom gear and custom consumable creation and publishing: see §21, Custom Item Library
- [ ] Custom gear/consumable forms' "\* Required" hint stays visible once all fields are filled, not just while incomplete
- [ ] **Autofill, Android:** the Gear and Consumable picker search boxes, the Name, Quantity, Weight, Cost, Description and Rules fields on the custom gear and consumable forms, the GM-assigned Cost (Thrones) and Weight (kg) fields and each typed consumable quantity each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomInventoryItemForm.tsx`, `AssignedItemMetaFields.tsx`, `QuantityControl.tsx`)

## 14. Companions

Pet/companion stat blocks: currently just the Adeptus Arbites Cyber-Mastiff.

### How to test this page

Add the Cyber-Mastiff to a clean character, refresh, expand it, and compare every displayed value with its reference entry. Open each linked rule popup one at a time and record any entry that falls back to missing rules text. Collapse, re-expand, navigate away and back, then remove and refresh.

- [ ] Add the Cyber-Mastiff: full stat block (characteristics, Movement, Wounds, Skills, Talents, Traits, Weapons, Armour, Gear) all display and match the source
- [ ] Expand/collapse on the companion card works
- [ ] The trash button sits in the closed header, before the chevron, and stays there when the card is collapsed
- [ ] Remove the companion: a `Remove Companion` pop-up asks first, the card disappears only after the save finishes, and a refused save keeps the pop-up open and the card in place
- [ ] Click every individual Skill, Talent, Trait, and Gear entry on the expanded card: each should open a populated rules popup

**Watch for:** those popups work by guessing a reference ID from the entry's
display text (e.g. matching "Armour Plated" to the trait, "IR vision" to a
gear item by substring). It's the kind of thing that can silently show
"No additional rules text is supplied" instead of the real text if the guess
misses: worth actually clicking each one rather than assuming they all
resolve.

## 15. Drugs

Drugs and combat stimulants carried by the character.

### How to test this page

Add and remove a reference drug, then create a uniquely named custom drug. In the custom form, make one field invalid at a time and verify Add remains unavailable; then submit a valid form, refresh, edit/publish through §21, and remove it. Exercise quantity at 0, 1, and a large value.

- [ ] Add/remove from the reference list
- [ ] Add Frenzon: a `Duration` line reading `1d10 minutes` sits below the chips, the info icon beside the name shows only its description, and the "Rules" line opens a window with its Effect
- [ ] Add De-Tox: its "Rules" window shows an Effect heading and a Side Effects heading in the same style, and the info icon beside the name says "No description recorded."
- [ ] The trash button comes first among the Drug row's action buttons, with the quantity control after it
- [ ] A custom Drug with no weight recorded shows no weight chip, and its Remove pop-up is titled `Remove Drug`
- [ ] Removing a Drug asks `Remove [name] from this character?` with Remove and Cancel, shows waiting dots until the save finishes, and keeps the pop-up open and the row in place if the save is refused
- [ ] Custom drug creation: Name, quantity (positive whole number), Origin, Availability, Weight, and Value are all required before Add enables
- [ ] Custom drug creation and publishing: see §21, Custom Item Library
- [ ] Custom drug form's "\* Required" hint stays visible once all fields are filled, not just while incomplete
- [ ] **Autofill, Android:** the Drug picker search box, the Name, Quantity, Weight, Cost, Description and Rules fields on the custom drug form and each typed quantity each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomInventoryItemForm.tsx`, `QuantityControl.tsx`)

## 16. Experience

Total/Spent/Remaining XP summary, a read-only named Career Rank ledger, XP awards and corrections, and confirmed Career progression.

### How to test this page

Use two profiles: the owning player and the DM. Begin on a character with enough Total XP to make purchases across multiple ranks, including one Career branch. Spent XP is derived from persisted purchases on Characteristics, Skills, Talents, Traits, and Weapon Training plus an optional DM-applied Rank Up XP cost. Exercise Add XP, DM Remove XP, normal purchases and undo operations, then rank up one step at a time and refresh after every confirmation.

- [ ] Total, Spent, and Remaining XP are all read-only summary figures; there is no direct Total or Spent number input for either role
- [ ] Remaining XP = Total − Spent and recalculates live whenever either changes; it turns red if legacy/other data leaves Spent above Total
- [ ] In Edit mode, both the owning player and DM can Add XP; it requires positive whole-number Amount and non-blank Reason, increases Total only, and leaves Spent unchanged
- [ ] In Edit mode, only the DM can Remove XP; it requires positive whole-number Amount and non-blank Reason, cannot remove more than Remaining XP, decreases Total only, and leaves Spent unchanged
- [ ] In the Rank Up confirmation, the DM may apply one XP cost with required Amount and Reason, then change that same cost rather than stacking another; cancelling the Rank Up clears the unconfirmed cost and choices
- [ ] A confirmed Rank Up XP cost appears on the current named Rank Card under **Additional XP Spent**, using its recorded reason and exact cost
- [ ] Add XP awards never appear as purchases on a Rank Card
- [ ] Buy something on Characteristics, Skills, Talents, Traits, or Weapon Training, then return here without refreshing: Spent and Remaining move immediately; undoing it on its source page reverses the exact paid cost
- [ ] A Career-table Skill, Talent, Trait, or Weapon Training purchase appears under **Career Purchases from This Rank** on the rank whose table supplied it, even if the character bought it later
- [ ] Skill spending is counted and placed only from its persisted tier purchase records: a free granted tier is never reconstructed as a paid purchase from the Career table
- [ ] A Characteristic Advance, manual/off-Career purchase, Exotic Weapon Training purchase, or Rank Up XP cost appears under **Additional XP Spent** on the rank active when it was bought
- [ ] Every reached named rank on the character's actual Career path has one collapsible card; the current card appears first and is expanded by default, older ranks follow in descending order, and untaken branches never appear
- [ ] Rank Up remains disabled until Spent XP reaches the next rank band's minimum; Total XP alone never unlocks it
- [ ] Confirming Rank Up advances exactly one named rank and updates the Background page's read-only Rank automatically
- [ ] At a Career split, the confirmation requires one valid next path; after choosing it, later reached cards and next ranks remain on that path (including Adept's shared Scholar rank)
- [ ] With one available Alternate Rank, the normal and Alternate Rank appear as two inline Rank type choices; with two or more available Alternate Ranks, a separate Rank type picker opens, uses an X close action, and returns only the selected Rank type to the confirmation
- [ ] The Rank Up review offers one optional **Spend XP** action for the Rank Up cost; once applied, the card shows Amount, Reason, and a compact **Change XP Cost** action
- [ ] On a phone, the Applied Rank Up XP Cost box keeps Amount and Reason on the left and the **Change XP Cost** button on the right, beside each other; a long reason wraps beside the button and never pushes it underneath (`ExperienceTab.tsx`, `uiSplitRowTop`)
- [ ] At the final Career rank, no further Rank Up action appears; Add XP remains available in Edit mode and the DM can still Remove XP
- [ ] In player Edit mode, the player sees Add XP but never Remove XP or Rank Up; in View mode no XP or Rank actions are interactive for either role
- [ ] On the DM's Rank Progression card, Add XP and Remove XP sit side by side, then a grey line, then Rank Up on its own full-width line, at every screen width; Rank Up pulses red only while a Rank Up is available and does not pulse while it is disabled (`ExperienceTab.tsx`, `Button` `pulse`)
- [ ] Refresh after several purchases, DM transactions, and a branch Rank Up: totals, transaction attribution, current Rank, and Career path all persist unchanged
- [ ] **Autofill, Android:** the Amount and Reason fields in the Add XP, Remove XP and Spend XP forms each show no autofill suggestion row above the keyboard (`ExperienceTab.tsx`)
- [ ] The Spend XP, Change XP Cost, Add XP and Remove XP pop-ups all have a red title, with no amber or green title (`CenteredTitleHeader.tsx`, `ExperienceTab.tsx`)
- [ ] The Complete Background pop-up has a red title in the same header as the other pop-ups and no close button, and Character Found in the Claim a Character form, and Ownership and Claim History on the Admin tab, are red section headings with the red bar (`SectionHeader`)
- [ ] On the Experience tab, rank card titles are grey-white and larger than other card titles; "Career Purchases from This Rank", "Additional XP Spent" and "Final XP Adjustments" are red headings with a left bar; the Party roster character names are medium weight (`ExperienceTab.tsx`, `PartyRosterTile.tsx`)
- [ ] Pop-up titles and headings use Title Case with small words such as "to", "of", and "and" in lowercase, "&" in place of "and", and no em dash, for example "Unable to Load", "Keep Your Chat?", "Description & Rules", and "Skin of Iron: Rank 2"
- [ ] The six XP cost pop-ups (Talent picker, Skill picker, Skill upgrade, Elite Advance skill, Train Weapon Group, and Add Exotic Weapon) all look like a custom form: a title that names the item (for example "Upgrade Awareness to +10", "Train Basic Weapon Training (Bolt)", or "Add Avenger Shuriken Catapult"), then a red "Details" heading over a box holding the required XP Cost box with the star, then the Required note, and a submit button beside Cancel; the narrow width is the same in all six, the Close cross on the Talent, Skill, Elite Advance, and Add Exotic Weapon pop-ups returns to the list, a refused save leaves the pop-up open, and pressing Enter in the cost box submits (`XpCostForm.tsx`)
- [ ] In the custom Psychic power form, the Discipline, Action, Range, and Sustained choices still pick as before and each has its star; clicking the Name, PT, and Description labels focuses their boxes; on the Background tab clicking Age, Height, and Weight focuses their boxes, and the Age info button beside its label still opens (`CustomPowerForm.tsx`, `BackgroundTab/index.tsx`)
- [ ] The headings above the chip rows (each Weapon Training group, Exotic Weapon Training, and Disciplines on the Psychic tab) are still centred, and the Points captions on the Corruption and Insanity tabs, Psy Rating, Quirks and the Background picker labels use the shared form label colour (`FormLabel.tsx`, `WeaponTrainingTab.tsx`, `PsychicTab/index.tsx`)
- [ ] First Name and Device Name on the Welcome screen, Device Name and Recovery Code on Connect Existing Account, and Recovery Code on Claim a Character use the shared blue uppercase form labels with no red bar, the Device Name and Recovery Code stars kept, and the information icons beside First Name and Device Name (`Onboarding.tsx`, `IdentityRecoveryForm.tsx`, `RecoveryCodeInput.tsx`)
- [ ] Escalate, Upgrade and Downgrade Characteristic, Close Session, the Skill upgrade confirmation, the four Weapon Training confirmations, Archive Campaign, Rotate Code, and Cancel New Account Setup all show a centred sentence in a narrow pop-up with the confirm button on the left and Cancel on the right below the shared inset footer divider. Cancel New Account Setup has "Cancel account setup" on the left and "Keep setting up" on the right; the confirm button shows waiting dots during a save and Cancel is off until it ends (`ConfirmModal.tsx`).
- [ ] Release This Character and Force Release This Character now have a close cross as well as Cancel; Keep Your Chat still has no close cross and its Keep and Move buttons sit side by side; the typed-DELETE pop-ups look the same, with the typed box above the buttons and Delete Permanently off until DELETE is typed; a blocked Remove shows one full-width Close button; a Remove with a second action shows that action above the buttons; "Unlink Other Device?" and "Unlink This Device?" are narrow with their details lists intact (`ConfirmModal.tsx`, `DeleteConfirmModal.tsx`, `RemoveEntryButton.tsx`, `Settings.tsx`)
- [ ] Pop-up footers use the shared two-column grid where there are two actions, with an inset divider aligned to the header where the shared picker, confirmation or form shell draws a footer. The Experience Add, Remove, Spend and Change Cost forms are narrow, as is Unlink Last Device ("Unlink anyway" left and "Keep connected" right); the Concealed Weapon installer has Back and Cancel (Cancel alone on the first step), the Implant picker weight and craftsmanship steps have Add or Continue on the left and Back on the right, and the Trait, Talent and Homeworld acquisition pop-ups have Cancel beside the submit button. Descriptions and prompts in those pop-ups are the larger desktop size, and Career starting choice is narrow.
- [ ] Confirm Rank Up shows Confirm Rank Up and Cancel in a footer under a line, with no Required note; the footer stays in view while the choices scroll, the window hides while the rank type list or an XP form is open and while saving, and its choice buttons stay one per row on a phone (`ExperienceTab.tsx`, `CustomFormShell`)
- [ ] In Confirm Rank Up and in any custom item form, pressing Enter with a button focused presses that button and does not send the form (`CustomFormShell`)
- [ ] The QR code, Position Portrait and character History pop-ups are the small size, the same width as a confirmation, on a larger phone and on a computer (`uiWidthSmall`)
- [ ] The Manage windows, Manage Devices, the startup error, the chat window, the implant picker steps and the Concealed Weapon installer are the medium size, the same width as Confirm Rank Up (`uiWidthMedium`)
- [ ] On a tablet, information pop-ups and Complete Background are as wide as other medium pop-ups, and on a wide screen both are as wide as a picker list (`uiWidthLarge`)
- [ ] On a tablet, the welcome card, the full screen error message, the Corruption and Insanity points panels and the exotic weapon pill row share one width (`uiWidthContent`)

**Watch for:** there is no player-submitted proposal or DM-approval workflow
on this page: XP changes are either real purchases or direct DM actions. If
anything in the app still references submitting a spend for approval, or a
Pending/History toggle here, that's a leftover pointing at the old system,
not current behaviour, and is worth flagging on its own.

## 17. Notes

Player's personal notes, structured entries (Title + Note text, each with its own timestamp), not the DM's session notes elsewhere in the app.

### How to test this page

Start on a character with old-style plain-text notes (a legacy fixture, `notes` saved as a plain string) and confirm it still shows/edits exactly as it always did. Add several new entries with distinct titles and enough body text to exceed three lines. Exercise add, edit, delete-with-confirm, and search, then repeat the read-only checks as a non-owner. Test at both phone and desktop widths.

- [ ] A character with old-style plain-text notes and zero structured entries still shows that text in a plain editable textarea (or plain read-only paragraph for a non-owner), unchanged from before
- [ ] Adding the first structured note while legacy text still exists wraps the old text into its own entry (titled "Notes") alongside the new one: nothing is lost, and the page switches to the card list from then on
- [ ] Add Note requires both Title and Note text: Add stays disabled until both are filled
- [ ] Notes display as cards, two per row on both phone and desktop, sorted newest-first
- [ ] A note's preview shows up to three lines of its text and stops there (no more, no less) regardless of how short or long the actual note is: card heights stay consistent within a row either way
- [ ] Tapping a card opens it for reading only: no Title/Note inputs, no Save button, just the full text
- [ ] Each note title is a medium weight name that turns white when the card is hovered, and the card's Delete button comes before Edit
- [ ] Edit sits on the card itself, next to Delete; opening it pre-fills Title and Note with the entry's current values, and Save updates the card in place and bumps its date
- [ ] Deleting a note arms a confirm step (`Delete [title] from this character?` with Delete/Cancel) instead of deleting on the first tap
- [ ] On a narrow phone screen, the title, preview text, and date never overlap the Edit/Delete buttons: Edit/Delete sit on their own row above the content on mobile, back inline with it on desktop
- [ ] Search box (shown only once at least one note exists) filters by both title and note text, case-insensitive, live as you type
- [ ] A search with no matches shows "No notes match your search.", distinct from the true empty state's "No notes yet."
- [ ] Read-only mode: the search box still works and cards still open for reading, but there's no Add button and no Edit/Delete on any card
- [ ] **Autofill, Android:** the search box, the Title field and the Note field each show no autofill suggestion row above the keyboard (`NotesTab.tsx`)

## 18. Background

Identity (Character Name, Player Name), Appearance (Age, Gender, Skin, Hair, Eyes, Height, Weight, Quirks, Detailed Appearance), and Background (Homeworld, Career, Rank, Divination, Personal History): the cascading-selection page. On mobile, Appearance and Background are a swipeable tab pair below the fixed Identity section; on desktop they sit side by side.

### How to test this page

Use a fresh character claimed by a player. Confirm the mandatory setup appears before the sheet, then select a valid Homeworld and Career and enter the sheet. Record the header plus stored Background state before deliberately invalidating the cascade by changing each parent. Refresh after every cascade. Inspect the Career, read-only Rank, and Divination information modals, then compare Skills, Traits, Talents, Weapon Training, Characteristics, Insanity, and Cybernetics to confirm the recorded starting benefits. Test the Appearance fields at both a mobile width (swipe/tap between Appearance and Background) and a desktop width (both shown side by side, each of Career/Sanctioning Effect/Rank on its own full-width row).

- [ ] A player opening a fresh claimed character sees **Complete Background** before any character-sheet page; the normal sheet menu and Appearance fields are not shown behind it
- [ ] The setup has no close control and cannot be dismissed with the backdrop or Escape; **Return** is the explicit dashboard exit
- [ ] A fresh character starts with Feral World selected; **Continue** remains disabled until Career is complete and has automatically assigned Rank, and changing Homeworld before continuing updates the available Careers correctly
- [ ] Careers with starting choices, Imperial Psyker sanctioning, Homeworld choices, and Tech-Priest implants use the same follow-up screens and apply the same results here as on the normal Background page
- [ ] If character editing is disabled, the setup explains that the DM must enable editing and leaves its selection and Continue actions disabled
- [ ] Returning to the Dashboard preserves completed selections and unfinished follow-up results; reopening the character resumes from the persisted setup state
- [ ] Confirming Continue persists Background completion and opens the full character sheet; refreshing or revisiting never shows the setup again
- [ ] A DM can open an incomplete character normally without being forced through the player setup

- [ ] Pick a Homeworld and supported Career: the Career automatically assigns its starting Rank
- [ ] Rank shows the active rank name, tier, XP band and any path metadata. The Rank information pop-up explains how spent XP determines Rank and what each Rank’s Advancement Scheme offers.
- [ ] Before Background is confirmed, saving an eligible Rank 1 Career opens the Advance Scheme picker in Complete Background and on the Background tab. Keep the standard rank or choose an alternate. The Rank tile can reopen the picker while the character is eligible and editable. After Continue confirms Background, the Rank tile shows the chosen rank as read-only, even for the DM.
- [ ] Higher ranks and their alternate ranks are chosen through Rank Up on Experience. Background displays the active rank in a read-only tile.
- [ ] Switch to a Homeworld that does _not_ support the current Career: Career, Rank, and any stored Career path all clear automatically
- [ ] Switch to a different Career: it assigns the new Career's starting Rank and clears the old Career path; reselecting the same Career does not reset a legitimately progressed Rank
- [ ] The Career picker only ever lists careers the currently-selected Homeworld actually supports
- [ ] Homeworld information lists **Starting Skills** and **Starting Traits** with their info buttons. Forge World's “Basic Skill” notes appear beside the relevant skills.
- [ ] Career information labels the origin-specific description with the selected homeworld’s name, for example **Hive World Background**. Starting Skills, Starting Talents and Starting Gear use lists. Each choice stays together on one list entry, and parenthetical details stay with their item.
- [ ] Divination picker sets the result text and info modal correctly

**Expected:** Homeworld Traits are calculated from the selected Homeworld and
shown as read-only entries on Traits. Their permanent mechanical effects and
grants apply across the relevant pages without saving duplicate Trait entries.
Starting Skills that are merely listed by the Homeworld remain informational;
Trait rules that explicitly change Skill use are applied automatically.

- [ ] Player Name can be edited and re-saved while no live owner profile name exists; after a player with a profile name claims the character, it shows that live name and becomes read-only
- [ ] Age only accepts whole numbers 1 and up: typing 0 or a non-numeric value is rejected outright, no error message, the field just doesn't change
- [ ] Weight only accepts whole numbers 1 and up, same rejection behaviour as Age
- [ ] Height accepts up to 2 decimal places (including values under 1, e.g. 0.85): a 3rd decimal digit is rejected as you type it
- [ ] Gender: Male/Female set directly; Other opens a sub-step: leaving the name blank stores "Other" as-is, typing a name stores that name instead; re-opening Other on an existing custom value pre-fills the name field
- [ ] Skin, Hair and Eyes list their presets alphabetically, followed by Other. As with Gender, Other opens the shared Rename form, saves `Other` when left blank, and pre-fills a previously saved custom value when reopened.
- [ ] Picking a Skin/Hair/Eyes option ending in "(any)" (Stained, Dyed, Lenses) opens a follow-up asking what colour/kind: leaving it blank keeps the option as-is (e.g. "Stained (any)"), typing a value combines it (e.g. "Stained (Blue)"); re-picking an already-qualified option pre-fills what was typed before
- [ ] Quirks uses the shared blue form label, with the shared 36px corner-marked Add button and its 21px red plus at the right on mobile and desktop (`AddButton` with `primary` and `size="sm"`). The list shows the muted “No quirks yet.” when empty, including in read-only view.
- [ ] Add multiple quirks from the searchable, alphabetised picker, which stays open between picks and excludes already-added quirks. The shared chips wrap and display alphabetically. In edit mode, each chip has a red remove (×) button that opens the shared confirmation pop-up.
- [ ] Other is last in the Add Quirk picker and stays available when searching. It opens the shared Appearance Rename form. Save adds the trimmed name or `Other` if left blank. An already-added name cannot be saved again. Save and Cancel return to the picker with the search intact.
- [ ] Divination's result text wraps across multiple lines instead of being cut off with an ellipsis. The info button beside the Divination label explains divinations, even before a result is selected. The info button beside a selected result opens its effect without opening the picker. Both buttons work in read-only view.
- [ ] Homeworld, Career, Divination and Rank use the shared borderless picker tile. Tap an enabled tile outside its info button to open its picker. Selected tiles keep their chips. Sanctioning Effect uses the same surface for its read-only value. Complete Background shares the tiles and uses their navy pop-up fill (`PickerField`).
- [ ] Identity, Appearance and Background use the shared red ruled headings and 36px section spacing. On mobile the active Appearance or Background section follows the shared gap below the tabs; desktop keeps the two columns.
- [ ] Age, Height, Weight and the Gender/Skin/Hair/Eyes controls share the 44px minimum control height. Height and Weight show the yellow `m` and `kg` suffixes inside the right edge of their input boxes.
- [ ] Gender, Skin, Hair and Eyes use the shared borderless slate picker tile with a red chevron on the right, a blue label 10px above it and plain Select placeholder text without surrounding dashes. Tapping the whole tile opens its picker; the disabled tile cannot open it.
- [ ] The Gender, Skin, Hair and Eyes group has 16px from the upper divider to the label line box and 20px from the bottom of the tiles to the lower divider (`uiStackBody`, `uiFieldGroupBeforeDivider`).
- [ ] On mobile, both Appearance field grids use 12px between rows and a 10px label-to-control gap. Check that the visible space around Weight, Hair and Eyes looks balanced (`uiTwoColumnFieldGrid`, `uiFieldLabelGap`).
- [ ] Career, Sanctioning Effect, and Rank each get their own full-width row on desktop: never squeezed into a shared 2-column grid, even when Sanctioning Effect isn't present
- [ ] Selecting Imperial Psyker as Career and completing the Sanctioned Psyker acquisition (rolling 3d10 for the starting age increase) actually adds that roll to Age: the Age field shows the combined total (base + roll), and its info icon shows a "Modifiers" breakdown listing "Sanctioned Psyker: +X"
- [ ] After completing Sanctioned Psyker, click Age to edit it: the input shows the raw base (not the combined total); typing a new base and committing (blur/Enter) re-adds the Sanctioned Psyker roll on top of the new value, so the modifier keeps applying no matter how many times Age is edited afterward
- [ ] The Sanctioning Effect picker's "\* Required" hint (when a roll is still needed) stays visible once every field is filled, not just while incomplete

**Career starting-benefit choices:**

- [ ] Picking a career with any real "or" choice in its starting skills/talents (currently Guardsman or Adept) pauses on a dedicated choice screen instead of committing the career immediately; Confirm stays disabled until every choice is made
- [ ] Picking a career with no starting-benefit data yet (any career besides Guardsman/Adept, or Imperial Psyker which has its own separate Sanctioning screen) commits immediately with no extra screen, unchanged from before
- [ ] Cancel out of the starting-choice screen: no career gets committed and the Career picker reopens
- [ ] After confirming Guardsman's choices, switch to Adept, then back to Guardsman: the choice screen appears fresh each time and doesn't carry over the previous career's picks
- [ ] **Autofill, Android:** Character Name, Player Name, Age, Height, Weight, Detailed Appearance and Personal History, the Quirks and other picker search boxes, the colour or kind field in the Skin, Hair and Eyes follow-up, the custom Gender name field and the Mind Cleansed starting insanity field each show no autofill suggestion row above the keyboard (`BackgroundTab/index.tsx`, `FormField.tsx`, `PickerModal.tsx`, `AppearanceTraitPicker.tsx`, `GenderPicker.tsx`, `HomeworldTraitAcquisitionModal.tsx`)

## 19. Archeotech

Rare Archeotech items: some of which are also armour, weapons, shields, or explosives.

### How to test this page

Add one fixture of each type: Armour, Weapon, Grenade/Mine, and plain item. Keep Archeotech open in one browser tab and the linked destination page in another, then equip/stow and change quantities from both sides. Refresh both tabs and verify the same underlying record is shown. Complete one custom draft/publish/archive lifecycle through §21.

- [ ] Add an Archeotech item typed as Armour: confirm it also appears on the Armour tab, and equipping/stowing from either tab stays in sync immediately (this is genuinely the same underlying list on both tabs, not a copy, so it should never need a refresh to agree)
- [ ] Same check for one typed as a Weapon (Weapons tab) and one typed as a Grenade/Mine (counts toward the 2-type grenade limit in §9)
- [ ] A plain (non-armour, non-weapon) Archeotech item behaves like a normal gear-style entry
- [ ] Every Archeotech item card has its description behind the information icon beside the name, a `Rules` line showing "-" until rules text exists, and a `Qualities` line when the reference lists special rules; a cybernetic item shows a plain `Craftsmanship` line
- [ ] An item with its own Notes is an expandable card with the trash button in the closed header and the chevron last, and the `Notes` line appears only when it is expanded; every other item is a flat row with the trash button first
- [ ] The Remove pop-up of every Archeotech item, whether it is a row or a card on the Archeotech, Armour, Cybernetics, or Weapons tab, is titled `Remove Archeotech Item`, and an Archeotech row shows the source chip when the item has a source
- [ ] Removing an Archeotech item, from an expandable card or a flat row, asks `Remove [name] from this character?`, shows waiting dots until the save finishes, and keeps the pop-up open and the item in place if the save is refused
- [ ] Custom archeotech creation and publishing: see §21, Custom Item Library
- [ ] Custom archeotech form's "\* Required" hint stays visible once all fields are filled, not just while incomplete
- [ ] The Cameleoline Grid opens a `GM-Assigned Values` pop-up with required `Cost (Thrones)`, `Weight (kg)` and `Rarity` fields, `Add to Inventory` stays disabled until all three are filled, and the added item shows the entered weight and never the word `Varies`
- [ ] **Autofill, Android:** the Archeotech picker search box, every field in the custom Archeotech form and the GM-assigned Cost (Thrones) and Weight (kg) fields each show no autofill suggestion row above the keyboard (`PickerModal.tsx`, `CustomArcheotechForm.tsx`, `AssignedItemMetaFields.tsx`)

## 20. Admin (DM only)

DM controls: claim history and access overrides. There is no current XP-proposal workflow.

### How to test this page

Keep the DM on Admin and the owning player on the same character in a second profile. Perform ownership/edit changes from their respective screens while observing both sessions live. Refresh after every action and inspect the claim log.

- [ ] No XP-proposal approval or rejection controls appear: the current product has no proposal workflow, and legacy proposal documents cannot be created or changed by the client
- [ ] Claim history stays closed initially; pressing Open History loads at most the latest 50 events, shows the correct owner name (not just a raw ID) for the most recent claim, and Close History removes the list without stale content when reopened
- [ ] Force Release Ownership actually unclaims the character (owner becomes "None") separately from Toggle Player Edit Permission, which only flips whether the _current_ owner can edit: confirm these are doing two different things, not the same thing twice
- [ ] On an unclaimed character, Force Assign To… opens a picker listing every campaign member by resolved first name (falling back to their raw UID for a member with no profile name yet); selecting one immediately assigns the character to them and turns Player Edit Permission on
- [ ] Force Assign To… is disabled when the character is already claimed or when the campaign has no members yet; the current owner is never offered as an assignment target
- [ ] Tab is genuinely invisible/inaccessible to non-DM players
- [ ] Pressing Open History keeps the list closed until the entries have loaded, with no loading text; on a slow connection a dimmed cover with dots lies over the Claim History card only until the history opens complete (`AdminTab.tsx`)
- [ ] XP History lists each change as a filled row with a small gap between rows, and the opened claim history lists its events the same way, scrolling inside its section once it is taller than 16rem (`ExperienceTab.tsx`, `AdminTab.tsx`, `DividedList`, `uiScrollingList`)
- [ ] In Confirm Rank Up an applied XP cost shows its amount, reason and Change XP Cost button straight inside the box under its title, with no second box (`ExperienceTab.tsx`)
- [ ] Pressing Force Assign To… opens the player picker only once the member names have resolved, with no loading text (`PlayerPicker.tsx`)
- [ ] Pressing Delete on a character row, on a campaign, or on an archived custom item shows nothing new until the count of affected documents is ready, then the "Delete?" question appears with the number in it; on a slow connection a dimmed cover with dots lies over the row or window that was pressed, an archived custom item included (`DeleteConfirmModal.tsx`)
- [ ] Releasing a character as a player, or having the DM take the character while the sheet is open, shows the overlay with dots over an empty area, with no "Releasing character" or "Returning to dashboard" text, until the Dashboard appears
- [ ] Tapping Experience in the sheet menu keeps the previous tab on screen until the XP history has loaded, then shows the Experience tab complete with its history already in it; on a slow connection the overlay covers the previous tab, and no "Loading XP history" text appears (`xpHistoryStore.ts`)

## 21. Custom Item Library

Not a page: a system shared by Gear, Consumables, Drugs, Archeotech,
Weapons (Ranged/Melee/Grenades/Shields), Armour, Force Fields, and Traits.
Any custom item you create goes through the same draft → publish → archive
lifecycle. Test it once, deliberately, rather than trusting it works the
same everywhere it's used.

### How to test this system

Use three profiles: creator/player A, unrelated player B, and the DM. Give at least two characters copies before editing so propagation is measurable. At every lifecycle state, record which profiles can see the definition and which characters hold copies. Refresh all profiles between draft, publish, update, and archive.

- [ ] Every custom equipment form (Gear, Consumable, Drug, Implant, Armour piece, Force field, Ranged, Melee, Grenade, Shield, and Archeotech) has a Description box and a separate Rules box; save a draft with both filled, publish it, and confirm the Description sits behind the information icon beside the name and the Rules sit behind the icon on the item's `Rules` line, on a character copy and after Update all copies
- [ ] Create a custom item as a normal player: it starts as **draft**, and only you can see it (log in as a second player/character and confirm they can't)
- [ ] As DM, the same draft item is visible in admin view before publishing
- [ ] DM publishes it: status becomes **published**, and it's now visible to every player in the picker, not just its creator
- [ ] Edit a published item's definition: it should show both a live published version and a pending draft version at once; "Update All Copies" should only appear now, not before the edit
- [ ] Run "Update All Copies": every character currently holding a copy of that item reflects the edit
- [ ] Archive a published item: it disappears from every character that had a copy of it, not just from the library list
- [ ] Try triggering Publish/Archive/Update twice quickly (double-click): the button should show its busy state ("Publishing…" etc.) and not fire twice
- [ ] "Update All Copies" on an item that currently has an unpublished draft also publishes that draft as part of the same click: confirm the item's status flips to Published and the "pending draft" state clears, you shouldn't need to press Publish separately first or afterwards
- [ ] A weapon/armour/gear card for a custom item you didn't create shows no edit-definition controls at all unless you're the DM: you can still see and equip/use it, just not edit its underlying definition
- [ ] For a non-repeatable item (e.g. a Trait), once you've added a copy of a specific custom item from the library, that same item no longer appears in the add picker: confirm you can't select it again and end up with two copies of the same one
- [ ] On Gear/Consumables, Cybernetics/integrated Weapons, and Weapons/Shields, create one visible custom item in each paired category: both appear on the correct sub-tab once, neither leaks into the other category, and switching between the paired views does not duplicate rows

## 22. Offline & Account Sync

### How to test this system

Use browser network controls or disable the device network, but verify the browser is genuinely offline rather than just slow. Make an edit while offline, reconnect, and confirm it synced. Separately, open the same character in two tabs on one device and confirm an edit in one appears in the other without a refresh.

- [ ] Turn off network connectivity while on any tab: an amber "You are offline" banner appears at the bottom of the screen
- [ ] Make an edit while offline, then reconnect: confirm the edit actually persisted and synced rather than being silently lost
- [ ] Banner disappears automatically once reconnected
- [ ] Open the same character sheet in two browser tabs on the same device at once: Firestore's offline cache is explicitly configured to be shared/multi-tab aware, so an edit in one tab should appear in the other without a manual refresh, and neither tab should silently overwrite the other's unsaved-but-committed change

## 23. PWA Install & Update

The app is installable and self-updates via a service worker: this is
separate machinery from the in-app Offline banner above and worth checking
on an actual installed copy (phone home-screen icon or desktop PWA install),
not just a browser tab.

### How to test this system

Use three environments: a clean browser profile, an already-installed PWA on the old release, and a normal development tab without a service worker. Record the deployed version before each launch. Test normal update, interrupted update, and restart.

- [ ] Fresh install / first-ever load shows the "Loading…" splash, not "Updating…"
- [ ] Ship a new deploy and reopen the installed app: it should briefly show an "Updating…" splash, then land straight in the app with no further reload prompt (the reload happens automatically, not via a "New version available" button)
- [ ] Immediately after that auto-update, the app should skip straight past the splash on that specific load: no double-splash flash
- [ ] Simulate a stalled update (start the update, then kill connectivity before it finishes): after roughly 30 seconds it should give up waiting and fall back to the previously-cached version rather than hanging on "Updating…" forever, and a "Couldn't download the latest update" toast should appear once it lands
- [ ] In a plain dev/browser tab (no service worker registered) the app should simply load directly with no splash-related hang at all
- [ ] With the current version already cached, launch the installed app five times in succession: every launch leaves the splash, restores the intended route, and later launches show no progressive slowdown or stuck "Updating…" state
- [ ] After an approved deployment, inspect the main document and a hashed asset: the document has the configured CSP, clickjacking, MIME, referrer, permissions and same-origin headers; HTML/service-worker files are not long-cached, while the hashed asset is immutable

## 24. Onboarding & First Launch

First-ever launch on a new device/browser profile. The step you're on lives
in the URL (`?step=`), not just component state.

### How to test this page

Use a new disposable browser profile for each path: new account, connect existing account, and refresh-on-code. Copy the generated recovery code to a secure scratch record and prove it on a second profile. At every step test refresh, Back, and Forward before completing onboarding.

- [ ] Create Your Account step: "Create new account" stays disabled until both a first name and a user-chosen device name are entered; first-name spaces are stripped as you type and its first character is automatically capitalised
- [ ] Creating a new account generates and displays one recovery code: copying changes the button label to "Copied", the confirmation checkbox can be selected independently, and "Continue to dashboard" stays disabled until the checkbox is selected
- [ ] In every recovery-code field, focusing an empty input may display the fixed `DH-` prefix without storing it; typing, deleting across either automatic dash, and backspacing the displayed prefix never produces `DH-DH`, while pasting a complete `DH-XXXX-XXXX` code replaces the field cleanly without duplicating or corrupting the prefix
- [ ] Press Enter to submit first-name creation, account lookup, and the saved-code confirmation: each behaves exactly like its visible primary button and never starts a duplicate request
- [ ] Browser Back/Forward moves correctly between Create Your Account → Save Your Recovery Code and Create Your Account → Connect Existing Account, matching whichever path you took
- [ ] Press Back from Save Your Recovery Code: the standard confirmation opens; "Keep setting up" preserves the same code and checkbox state, while "Cancel account setup" invalidates that code, clears the unfinished name/code state, and returns to Create Your Account
- [ ] Retry Create New Account after deliberately interrupting the first response: the server returns the same unfinished account and recovery code rather than creating a second account
- [ ] Hold account creation, connection, completion, or setup cancellation pending and try Back/Escape/repeated submission: the active screen remains visible and locked, no abandoned request later advances onboarding, and failure leaves a usable screen with one action-error toast
- [ ] Refresh the page while sitting on the show-code step: the code is re-fetched from the server rather than lost (it was never only in local state); if no code exists server-side for some reason, it quietly falls back to the Create Your Account step instead of showing a blank code
- [ ] Connect Existing Account: entering an active account's recovery code and a user-chosen device name performs one direct connection action; there is no reclaim/link choice and no existing device or account data is moved
- [ ] Pressing Connect existing account on a new device with nothing set up opens Connect Existing Account straight away; after creating an account, reloading on the code step and pressing browser Back, it first asks "Cancel New Account Setup", Keep setting up changes nothing, and Cancel account setup removes the unfinished account and then opens Connect Existing Account (`Onboarding.tsx`)
- [ ] After creating an account and reloading on Save Your Recovery Code, the header Back arrow opens "Cancel New Account Setup" straight away, before Reveal Recovery Code is pressed, and Cancel account setup returns to Create Your Account (`Onboarding.tsx`)
- [ ] Try the recovery code from an unfinished new-account setup on another device: connection is rejected until the creating device completes onboarding
- [ ] After onboarding completes once, closing and reopening the app never shows onboarding again; if an onboarded account is missing its required profile, the app fails closed with an account-profile loading error and never asks the user to recreate the name
- [ ] Connect a fresh device to an account that already has a saved first name: the control stays on "Opening account…" until the shared profile is live, then the dashboard opens directly
- [ ] **Autofill, Android:** First Name and Device Name on Create Your Account, and the recovery code and Device Name fields on Connect Existing Account, each show no autofill suggestion row above the keyboard, and First Name offers no saved name suggestion (`Onboarding.tsx`, `IdentityRecoveryForm.tsx`, `RecoveryCodeInput.tsx`)

## 25. Dashboard

The landing page after onboarding: separate DM and Player sections on one screen.

### How to test this page

Use a DM with active and archived campaigns, a player who belongs to multiple campaigns, and another connected device. Work through DM actions first, then campaign navigation and claim states. Refresh after every mutation.

**Startup and loading:**

- [ ] After the logo screen, the Dashboard appears complete: Your Campaigns, Campaigns You Play In, the Archived list and the recovery backup banner are all present on the first frame, with no loading text and nothing appearing afterwards (`StartupGate.tsx`)
- [ ] Open the app in a fresh browser profile with no saved data and block its network requests in the browser's developer tools: the logo screen shows a pop-up that cannot be closed with the backdrop or Escape, with one Try Again button (`StartupErrorModal.tsx`)
- [ ] Press Try Again with the block still on: the app reloads and shows the pop-up again; remove the block and press Try Again: the app opens normally
- [ ] After the Dashboard has opened, switch the network off: the Dashboard stays on screen with the last data and the pop-up never appears

**DM section:**

- [ ] On a wide screen, Your Campaigns and Campaigns You Play In sit side by side with no boxes round them, split by one grey line that runs down the page, with Create Campaign and Claim a Character as plus buttons in the main action look on their heading rows; on a phone only one group shows at a time with no box round it, and the swipe or tab control switches between them (`Dashboard.tsx`)
- [ ] On a phone, the open tab's button floats on the right a sixth of the way up the screen as a plus (or an eye where nothing can be changed) in the main action look on a softly blurred backing, stays still while you swipe between the tabs, and a long list scrolls far enough for its last card to sit above it (`FloatingAction.tsx`)
- [ ] On a phone and on a wide screen, every Add, View, Create, Claim, Equip and Stow heading button is the same plus or eye in the main action look, with no words, and a screen reader names it by its label (`ScreenAction.tsx`)
- [ ] On a phone, a sideways swipe anywhere below the tabs, right down to the bottom of the screen, changes tab (`useSwipeableTabs.ts`)
- [ ] On a phone, swiping sideways on Create Campaign, Claim a Character, Share App or Settings leaves the tab behind unchanged and keeps anything typed
- [ ] Create Campaign is inside Your Campaigns and opens the standard custom-form modal with permanent labels in Campaign Name (required) then Inquisitor Name (optional) order, a required note, and a contained action button; blank/whitespace-only campaign names are rejected
- [ ] Campaign names stop at 100 characters, and rapidly pressing Create still produces only one campaign
- [ ] Create a campaign from another connected device: it belongs to the same permanent account and appears on both devices after refresh
- [ ] Press Enter in Create Campaign and Edit Campaign: each submits once; while creation is pending, Escape/close/Cancel cannot hide its modal, while an edit keeps its Cancel action disabled; repeated Enter never starts another write
- [ ] Edit Display Name, Rename Device, Edit Campaign and Create Character each show a visible label above the box with a red asterisk, the cursor already in the first box, and the Required note with the submit button and Cancel in the pop-up footer; Edit Campaign shows Campaign Name above Inquisitor Name, as Create Campaign does (`CustomFormShell`, `FormField`)
- [ ] In those four pop-ups, Enter saves once when the button is enabled and does nothing when it is disabled; the boxes look read-only while saving
- [ ] Typing a new display name and pressing Cancel or the close cross, then opening Edit Display Name again, shows the saved name and not the typed one (`Settings.tsx`)
- [ ] On a phone, opening each of those pop-ups brings up the keyboard without hiding the box or the footer buttons
- [ ] Rename a campaign inline; Edit/Save/Cancel all behave
- [ ] Archive a campaign: it moves out of the active list into a collapsed "Archived (N)" disclosure, collapsed by default
- [ ] Restore an archived campaign: it reappears in the active list
- [ ] Delete a campaign (active or archived): requires literally typing DELETE, and actually removes it rather than just archiving it again
- [ ] Delete a disposable campaign containing enough sessions, custom-item versions and characters to require multiple 100-document pages; if the operation is deliberately interrupted, retrying finishes cleanup and removes the campaign without an oversized-batch error
- [ ] Use mouse and keyboard to open a campaign and to activate Edit, Archive, and Delete: each action button performs only its own action and never follows the campaign link underneath it
- [ ] Active campaigns are alphabetised intentionally, archived campaigns are newest-first, and reaching a 100-result query boundary shows the list-limit notice rather than silently hiding additional results
- [ ] The header's Share App panel opens from the Dashboard on every connected device, and its QR code points to the current app origin without an invite-mode query parameter

**Player section:**

- [ ] Every campaign the account belongs to appears once as a campaign link; the Dashboard does not render character cards, portraits, stats, or recovery codes in this section
- [ ] A campaign the account does not belong to never appears in Campaigns You Play In
- [ ] Selecting a campaign opens the campaign page on its Party section, where the player's own character and the permitted roster are shown as covered in §26
- [ ] Membership in several campaigns produces one link for each campaign without duplicates

**Claim a Character (button on the Campaigns You Play In heading, floating on a phone, and its modal):**

- [ ] "Claim a character" opens the standard custom-form modal; the code field validates the DH-XXXX-XXXX shape before "Find character" enables at all, and Cancel/close clears the previous code, preview, and errors
- [ ] Press Enter with a complete code to run Find Character once; closing while lookup is pending invalidates its late result/error so nothing reopens or toasts afterwards, while Escape/close/Cancel during the actual claim keeps the visible modal mounted until the claim settles
- [ ] Looking up a valid code shows character name, campaign name, and one of four distinct ownership states: unclaimed (green, claimable) / already yours / claimed by another player / claimed and locked by the DM: confirm the last two show different explanatory text even though both are equally un-claimable right now
- [ ] Claiming an unclaimed character navigates straight to its character sheet afterwards
- [ ] From another connected device, an account-owned character reports "already yours"; claiming an unclaimed character assigns it to the permanent account and makes it appear on both devices after refresh
- [ ] A failed lookup or claim shows exactly one crisp global toast above the modal backdrop and no duplicate red message inside the form; dismissing or retrying leaves the modal usable
- [ ] Open the Dashboard with a valid `?code=DH-XXXX-XXXX` link: the claim modal opens and performs exactly one lookup; closing it removes only `code` from the address while preserving other query parameters, and refresh does not consume another attempt
- [ ] Open the Dashboard with a malformed `?code=` value: no lookup request is sent, a specific invalid-link warning appears instead of a generic unexpected error, and closing the modal cleans the address
- [ ] Recovery backup banner appears only under its intended account/device conditions; copying the code works, and rotating the code replaces any stale code shown by the banner
- [ ] Entering an exact valid character recovery code still resolves normally; automated rule tests separately confirm that listing or querying the recovery index is denied
- [ ] **Autofill, Android:** Campaign Name and Inquisitor Name in Create Campaign, the Campaign Name and Inquisitor Name fields in Edit Campaign, the typed DELETE box and the Claim a character code field each show no autofill suggestion row above the keyboard (`Dashboard.tsx`, `RecoveryCodeInput.tsx`)

## 26. Campaign Overview

The per-campaign page, one section at a time through a section menu: Party,
Custom Item Library (DM only, §21) and Session History.

### How to test this page

Use a disposable campaign with at least two players, several characters, one applied session, one unapplied session, and custom items. Exercise character operations and JSON import/export before sessions. Refresh after every mutation and verify the owning player's view as well as the DM's.

- [ ] The campaign page opens on Party, with the campaign name as the page title, the section name in the toolbar; the GM and Inquisitor plaques sit at the top of the Party section only, and the Custom Item Library and Session History pages start straight under the toolbar (`CampaignOverview.tsx`, `PartySection.tsx`)
- [ ] The campaign name is the only top-level page heading, in grey-white, and the section name in the toolbar is the smaller red heading below it (`PageShell`, `TitleToolbar`)
- [ ] A missing or unreachable campaign shows a grey-white page-title heading: `No Campaign Selected`, `Campaign Not Found`, or `Unable to Load This Campaign`. The last has a red sentence and two buttons under it, while the same load error inside the Party section keeps the single red sentence with its buttons and no big heading (`ErrorPage`, `RouteLoadError`)
- [ ] The burger menu in the toolbar lists Party, Custom Item Library and Session History for the DM, and only Party and Session History for a player, as a plain list with no categories (`SectionDrawer.tsx`, `sections.ts`)
- [ ] Choosing a section switches in place, changes the toolbar title, puts `?section=` in the address, scrolls to the top and keeps the header house button going to the Dashboard
- [ ] On a character sheet the button at the left of the top bar shows a group of people, not a house, and opens that campaign's Party page, for a DM and for a player; everywhere else the house button still opens the Dashboard (`AppHeader`, `PartyIcon`)
- [ ] On a character sheet the phone or browser back button steps back through the tabs that were visited and then leaves the sheet for the page it was opened from, usually the Party page; a sheet opened straight from a link goes back to wherever the browser was before (`CharacterSheet`)
- [ ] Opening the page with `?section=custom-items` as a player, or with an unknown section value as either role, ends up on Party
- [ ] Each section reads its own data only while it is open: on a slow connection a dimmed cover with dots lies over everything below the top bar while it loads, and nothing pops in afterwards (`SectionPending.tsx`)
- [ ] Player: the Party section shows your own character as a tappable card first, then everyone else as plain rows that do not open anything, with no My Characters heading (`PartySection.tsx`)
- [ ] DM: the Party section lists every character in the same rows, with the search box and the Create box above them and no character set apart
- [ ] Character search box filters the character list live, by name substring
- [ ] DM: each character row has a gear button that opens the Manage Character window, with Recovery Code, History and Delete Character rows laid out like the Manage Campaign window on the Dashboard (`ManageModal.tsx`, `ManageActionRow.tsx`, `CharacterRow.tsx`)
- [ ] DM: the recovery code is not in the page until the eye button is pressed; pressing it fetches that one character's code and opens the same Reveal Code window as the account recovery code in Settings, with Copy code and Rotate Code, and Rotate Code asks for confirmation and then shows the new code (`RevealCodeModal.tsx`)
- [ ] Player: their own character card on the campaign page shows the same Reveal control for their own recovery code, and clicking it works the same way
- [ ] DM: press the plus button beside the search box, enter a name in the Create Character window and press Create: the window closes and you get back a recovery code in a toast that includes a copy button, distinct from the normal toast style; Cancel closes the window and clears the name
- [ ] Character names stop at 100 characters, and rapidly pressing Create still produces only one character
- [ ] DM: Import JSON (header kebab menu): rejects any file missing `recoveryCode` or `isEditableByPlayer` with an error toast rather than importing a malformed character; a valid import is issued a **fresh** recovery code, it does not reuse whatever was in the file
- [ ] Export JSON from a character sheet's kebab menu (available to the DM or the owning player), then re-import that same file: confirm the re-imported copy gets its own new recovery code rather than colliding with the original's
- [ ] There is no Clone Character action; export and import remain available for deliberate copying, and an imported character receives a fresh recovery code
- [ ] DM: Delete Character in the Manage Character window counts the affected documents, then opens a Delete Character window that asks for DELETE to be typed, exactly like Delete Campaign; Delete permanently stays disabled until DELETE is typed (`DeleteConfirmModal.tsx`)
- [ ] DM: Delete a character: confirm the old recovery code genuinely stops resolving anywhere afterwards, not just that the character vanishes from this list
- [ ] With a deliberately seeded character with far more claim-log and XP-proposal documents than a single batch could hold, deletion still succeeds: it runs as a resumable job with the Delete permanently button showing its waiting state, rather than refusing above a fixed document ceiling
- [ ] Per-character "History" modal lists claim/release/force-assign/force-release events newest-first, with a readable date on each
- [ ] Only the DM sees the History row in Manage Character; opening and closing it repeatedly loads normally each time without leaving a stale loading or error state
- [ ] Pressing History opens the pop-up only once the history has loaded, with no loading text; on a slow connection a dimmed cover with dots lies over the Manage Character window only until the pop-up opens (`CharacterRow.tsx`)
- [ ] Leave Campaign Overview open while another profile edits a character: the roster and session attendee names all update together from the same roster state
- [ ] Session History: Begin Session opens a pop-up that asks only for the date and the attendees, both required with a red star (at least one attendee must be ticked); the new session appears as a card with an "In progress" chip, no XP chip and no Edit button, and no XP is given yet (`BeginSessionForm.tsx`)
- [ ] While a session is open, the Begin Session button is disabled with the note "Close the open session before beginning another"; deleting the open session or closing it enables the button again; a second browser tab cannot begin another session either
- [ ] As DM, tapping an open session's card opens the Session in Progress pop-up with only Notes (Summary and DM Notes), no date, no attendees and no XP field; Summary is required, so Save stays disabled while it is blank, and the attendees stay as chosen when the session began; saved notes appear on the card; pressing the trash icon on the card opens the Delete Session pop-up and does not open the session; a player sees the In progress chip but the card is not tappable (`SessionCard.tsx`, `SessionForm.tsx`)
- [ ] On an open session card, a Close Session button beside the trash icon opens the Close Session pop-up filled from the saved Summary, DM Notes and attendees, and does not also open the session pop-up; a player does not see it (`SessionCard.tsx`); Close Session stays disabled until XP Awarded (which starts empty and accepts 0), Summary and at least one attendee are filled in; pressing it asks "Give N XP to the attendees. Is that correct?" (`CloseSessionConfirmModal.tsx`)
- [ ] Answering No cancels the save: nothing changes, the pop-up keeps your values; answering Yes closes the session, the card loses its In progress chip, shows the +XP chip and "XP Applied", each attendee's Total XP rises by the amount, and each attendee's XP history shows a session award; a close that would take a character above the XP maximum is refused with a message and changes nothing
- [ ] Closing a session with 0 XP says no XP will be given and writes no XP history; a session cannot begin or close with no attendee, and the server refuses it with "At least one attendee is required."
- [ ] Session summary and DM notes stop at 4,000 characters, XP accepts only a whole number from 0 to 100,000, and an attendee cannot appear twice
- [ ] "Apply XP" appears only on older closed sessions whose XP was never applied; after applying, it becomes a permanent "XP Applied ✓" badge: confirm there's no way to re-apply or undo it from the UI afterwards, and that a session closed through Close Session never shows it
- [ ] Edit a session's XP amount after it has been applied: the Edit Session pop-up says the characters' XP will be adjusted by the difference; raise 100 to 150 and confirm each attendee's Total XP goes up by 50 and the XP history shows a session adjustment of +50; lower it and confirm the matching reduction
- [ ] Edit an applied session to add an attendee (they receive the full amount) and to remove one (they lose it), then try a change that would take a character's Total XP below what they have already spent: the pop-up stays open, the message names the character, and no character's XP changes
- [ ] Edit a session whose XP has not been applied: no XP note appears, and Apply XP afterwards gives the edited amount (`SessionForm.tsx`, `useSessions.ts`, `adjustSessionXp`)
- [ ] Delete a session that has **not** had XP applied: the Delete Session pop-up asks "Delete the session on {date}?" with Delete and Cancel buttons, removes it from the list, no XP warning shown (`SessionCard.tsx`)
- [ ] Delete a session that **has** had XP applied: shows a warning ("This session's XP was already applied…") and an "Also remove {N} XP from attendees" checkbox in the same Delete Session pop-up
- [ ] Confirm that delete with the checkbox left unchecked: session is removed, every attendee's Remaining XP is unchanged
- [ ] Confirm that delete with the checkbox checked: session is removed **and** every attendee's XP total drops by the session's XP amount
- [ ] Cancel out of that pop-up after checking the box, then reopen it: the checkbox starts unchecked again rather than remembering the discarded state
- [ ] The Begin Session, Session in Progress, Close Session and Edit Session pop-ups use the same format as the custom item forms, with their fields in red titled boxes (Session, Notes and Attendees), the red Required note and the buttons in the footer; XP Awarded accepts only whole numbers up to 100,000 and drops letters, dots and symbols as you type (`SessionForm.tsx`, `CustomFormShell.tsx`)
- [ ] Edit on a session card opens the same pop-up titled Edit Session, filled in with the session's date, XP, summary, notes and attendees, with a Save button and the note about character totals; Save updates the card and Cancel leaves it unchanged (`SessionCard.tsx`, `SessionForm.tsx`)
- [ ] **Autofill, Android:** the character search box, the new Character Name field, and Date, XP Awarded, Summary and DM Notes in the Begin Session, Session in Progress, Close Session and Edit Session pop-ups each show no autofill suggestion row above the keyboard (`PartySection.tsx`, `BeginSessionForm.tsx`, `SessionForm.tsx`)

## 27. Messages

One private chat per Game Master, player and character. Each person keeps their own copy, reachable from the inbox button in the header and from a message icon button on character rows and cards. On a character sheet the header button is the message icon and opens that character's chat.

### How to test this page

Use a disposable campaign with a DM and two players on separate profiles, plus a second linked device for one player. Start with no chats, send messages both ways, watch unread counts without refreshing, then try delete, restore, export, release and deletion.

- [ ] The inbox button (a tray icon) sits in the header on every page except a character sheet, left of the Settings or Options button, for both DM and player, and opens the Inbox pop-up
- [ ] The pop-up closes when you move to another page, and stays open when you only switch tabs on a character sheet
- [ ] With no chats the list says so, with no loading text and no empty-state flash while the list loads
- [ ] The header button's badge counts the chats that have unread messages (99+ above 99), so two unread chats with the same player count as 2, its name reads such as "Inbox, 3 unread chats" or "Inbox, 1 unread chat", it updates live, and the badge disappears when everything is read (`HeaderMessagesButton.tsx`, `unreadChatCount`)
- [ ] As DM, every claimed character row in Campaign Overview has a message icon button (a speech bubble beside the gear) that opens that chat; unclaimed characters have none, and neither do players
- [ ] As a player, each of your character cards has a message icon button that opens the chat with your DM; pressing either button does not open the character sheet
- [ ] On a character sheet the header button is a speech bubble that opens that character's chat directly, and it is already there when the sheet appears, with no switch from the tray icon; on an unclaimed character there is no header button; the sheet has no Messages button of its own
- [ ] Rows show the avatar, character name, campaign and a yellow time (the 24-hour clock time while the chat is under 24 hours old, then a short date), newest first, with a Closed chip on closed chats; they show no other person's name and no message preview (`ChatInboxRow.tsx`)
- [ ] An unread chat row glows softly amber and shows a small amber dot beside the character name, with no number, and the glow and dot go once the chat is opened (`UnreadBadge`, `uiSoftAmberGlowPulse`)
- [ ] The rows of the inbox and of Recently deleted are filled rounded rows in the lighter navy used inside pop-ups, with a small gap between them, and the Recently deleted note is centred in the amber note style (`DividedList`, `colourFillModalRow`)
- [ ] The DM's rows show the character's portrait and the player's rows show the DM's initials (DM portraits are not built yet); portraits fade in without pop-in while scrolling a long list, and a missing portrait shows initials
- [ ] The conversation shows messages oldest to newest under Today, Yesterday and full-date dividers in local time, scrolls to the bottom on new arrivals, and shows "No messages yet" for an empty chat
- [ ] Under each message the time sits centred in amber text at the large size, as big as the time on an inbox row, outside the bubble: a message under a day old shows only the 24-hour time, an older one shows a date such as "8 Dec at 08:20", and one older than five months shows the full date with the year (`formatChatMessageTime`)
- [ ] Your own messages are sky blue with white text and the other person's are the raised grey, each on its own side (`colourFillSky`)
- [ ] The message column stays centred in the window whether or not the browser shows a scrollbar (`uiChatScrollbarGutter`)
- [ ] In a chat with more than 200 messages, the latest 100 show first; each Load older messages press prepends at most 100 with no gaps or duplicates and no jump to the bottom
- [ ] Sending arrives live in the other person's pop-up and raises only their unread count; the sender's own count stays zero
- [ ] Your own message appears at once, dimmed with no time, and turns solid when the server confirms, even for the first message after a quiet spell; a failed send removes it and puts the text back in the box; double-clicking Send writes one message; empty or whitespace messages cannot be sent; entry stops at 2,000 characters
- [ ] Opening a chat sets its unread count to zero once; opening a chat that is already at zero causes no write
- [ ] As DM on an unclaimed character, the chat shows a note and no reply box
- [ ] After a release or force release the chat shows a closed note and no reply box, and the messages stay; the same player reclaiming the character resumes the old chat; a different player gets a fresh empty chat while the old one stays closed in both inboxes
- [ ] Neither side can edit or delete an individual message; an unrelated account cannot read a chat or send into it; a linked device sees the same chats and sends as the same account
- [ ] The gear at the right end of each chat row, after the time, opens the Manage Chat window with Export Chat and Delete Chat, each with its information icon, the second with the trash icon; pressing the gear does not open the chat, and closed chats have the gear too; a chat opened from a character sheet has no gear, so the Back arrow to the inbox is the way to them (`ChatInboxRow`, `ManageChatModal`)
- [ ] Delete Chat in the Manage Chat window asks "Delete this chat?" in a pop-up with the normal red outline Delete button and Cancel; confirming closes both windows, the chat moves to Recently deleted and leaves the list and the unread chat count, and a toast says it can be restored for 7 days; a refused delete leaves the pop-up open with an error toast; the other person's copy is unchanged
- [ ] The Recently deleted tab lists the chat under the character name with the campaign name only, no other person's name, and, at the right end of the row, the days left ("N days left", "1 day left" or "Removal due") in amber text one step smaller than the time on an inbox row, with the restore icon button right after it and both centred vertically in the row; an "Earlier messages deleted" line shows under the campaign name when newer messages arrived after the delete; the restore icon button (the archive box with an arrow up) and no gear; pressing it asks "Restore this chat?" in a pop-up, and confirming returns it with the old messages in time order before any newer ones and a "Chat restored." toast, while Cancel restores nothing (`ChatBinRow`, `RestoreButton`)
- [ ] The amber note on the Recently deleted tab has the same space above it, from the tabs, as below it, to the first row (`uiStackBody`)
- [ ] A deleted chat that the other person messages again shows only the newer messages in Chats, and its hidden history is still restorable from Recently deleted
- [ ] **Staging only:** after 7 days the daily purge (03:00 UK time) deletes the old messages and the entry; a restore during a purge wins; one manual run deletes only chats older than 7 days
- [ ] Export chat downloads a text file with an export ID, creation time and time zone, the participants, the message count and a SHA-256 fingerprint, then every message with local date and time and the sender's name marked (DM) or (Player); a deleted chat exports only the messages after deletion
- [ ] The conversation has no Export chat or Delete Chat buttons; Export Chat in the Manage Chat window downloads the text file and shows "Chat exported with N messages.", and a failed export shows the server's message and downloads nothing (`ManageChatModal`)
- [ ] The message box and Send sit side by side with the same 8px gap on a phone and on a wide screen, Send as tall as the box, with the same space above the box as before (`uiButtonRow`)
- [ ] An export over 2 MB shows a clear error; the eleventh export within an hour is refused with a clear message; each export leaves a receipt that holds no message text
- [ ] As a player, Release Character in the sheet menu asks "Release This Character?" with Release and Cancel; Cancel does nothing; with a live chat, "Keep Your Chat?" follows with Keep my chat and Delete my chat, no Cancel, no close button, and Escape and the backdrop do nothing; the page waits for the answer; with no chat the page goes straight to the Dashboard
- [ ] As DM, Force Release Ownership asks "Force Release This Character?", then asks the DM the same keep-or-delete question, and the DM stays on the sheet
- [ ] Deleting a character from Campaign Overview asks the DM "Keep Your Chat?" afterwards when a live chat exists; deleting a campaign, active or archived, asks "Keep Your Chats?" with the count; players' copies are closed but never deleted; if some deletes fail, only those chats stay in the question
- [ ] Deleting a player's account removes that player's chats and messages and leaves the DM's copy closed with its messages kept
- [ ] At startup the logo screen waits for the chats list, so the badge never pops in; a chats failure or a load over 30 seconds shows the same error screen as campaigns
- [ ] On a phone width the pop-up fits, the list scrolls inside a fixed height, the reply box stays visible with the keyboard open, and there is no loading text anywhere
- [ ] **Autofill, Android:** the message box shows no autofill suggestion row above the keyboard (`MessageInput.tsx`)

## 28. Settings & Device Linking

Reachable only from the header while on the Dashboard route.

### How to test this page

Use one disposable account and several fresh browser profiles. Every browser is just a connected device; there is no primary/secondary distinction and a device never retains a hidden account underneath the connected one.

- [ ] Simply opening Settings does not load the device list and cannot show a device-list error toast; the list request starts only after pressing Manage Devices, and one failure produces one toast
- [ ] View Account Recovery Code: on an account that's never generated one, revealing it creates one on the spot rather than erroring
- [ ] Rotate Code: displays a new code once; the old code should stop working immediately afterwards (try it on a fresh device to confirm)
- [ ] Connecting an account is available only during onboarding; Settings has no paste-a-code account-switching form
- [ ] An account accepts at most 10 connected devices: the tenth connection succeeds, the eleventh is rejected without changing the device list, and unlinking one device allows a new connection
- [ ] Manage Devices shows the exact number of connected devices, every user-chosen name and link date, and marks the browser being used as "This device"
- [ ] A device created before naming was introduced appears as unnamed; opening Manage Devices prompts for a name on the current unnamed device, and any other unnamed device can be named from its row
- [ ] Rename the current device and another device, close and reopen Manage Devices, and confirm both saved names remain
- [ ] Unlink This Device removes only this device's connection and returns it to Create Your Account; no hidden earlier account or data reappears
- [ ] Unlink another device while it is open elsewhere: it returns to Create Your Account, loses access to the shared account, and every other connected device remains usable
- [ ] Unlinking another device from the device list asks `Unlink Other Device?` in a pop-up the same width as `Unlink This Device?`, and its Recovery code row says the code will be replaced
- [ ] Remote unlink automatically rotates the account recovery code in the same operation, displays the replacement code for saving or copying, and makes the previous code fail immediately
- [ ] Unlink the final connected device: a second warning explains that the recovery code is required to regain access; cancelling leaves the connection intact and confirming returns this device to Create Your Account without deleting the account
- [ ] Delete Account is available from every connected device, releases claimed characters, disconnects all devices, revokes recovery, and remains blocked until every owned campaign is deleted or transferred
- [ ] Recovery backup banner and Settings always show the same current recovery code after reveal or rotation; an old code disappears from all visible surfaces and fails on a fresh device
- [ ] **Autofill, Android:** Display Name, the Device Name add and rename fields and the typed DELETE box for Delete Account each show no autofill suggestion row above the keyboard, and Display Name offers no saved name suggestion (`Settings.tsx`)

## 29. Cross-cutting permission boundaries

None of this is a page of its own: it's the access-control logic sitting
underneath almost every button above. A green light in normal single-device
testing doesn't confirm the boundary is actually enforced; these are worth a
deliberate pass, ideally from a second device/browser profile logged in as a
plain player, not just skimmed as the DM.

### How to test this system

Use at least two identities: a plain player who doesn't own the character, and the owning player with editing toggled both on and off by the DM mid-session. Clear local cache between identities so a cached document isn't mistaken for authorised access.

- [ ] A player cannot edit a character they haven't claimed, even via a direct URL to that character's sheet: the page should visibly be read-only, not just "probably won't save"
- [ ] A player can only edit a character that is both (a) owned by them and (b) currently flagged editable by the DM: have the DM flip that flag off while the player still has the sheet open, then have the player try to make an edit: it should fail rather than appear to succeed and quietly not save
- [ ] The DM's own edit access defaults to **read-only** every single time a character sheet is opened, including reopening the exact same character a second time in the same session: confirm "Editing enabled" has to be pressed again each time and this choice is never remembered
- [ ] Releasing a character (player-initiated, from the kebab menu) clears ownership **and** the player-edit-permission flag together, rotates the Recovery Code so the releasing player cannot reclaim it with the previous code, and explains that moving devices uses the account recovery code instead
- [ ] Force-releasing or force-assigning a character (DM, from Admin) rotates the Recovery Code in the same ownership transaction, so the previous code stops resolving while ownership and edit permission change together
- [ ] The claim history log (§26) is append-only: there is no edit or delete control for an individual past entry anywhere in the UI
- [ ] Every successful claim, release, force-assign, and force-release produces exactly one matching History entry; a failed or cancelled ownership action produces none
- [ ] A player who is not a campaign member cannot create a custom-item draft for that campaign; becoming a genuine character owner adds membership and then allows the normal draft flow
- [ ] Only `sendChatMessage` creates chats and messages: an owner can only set their unread count to zero, put their copy in the bin, restore it or delete it, and the other person's copy never changes
- [ ] Recovery lookup accepts one exact `DH-XXXX-XXXX` code and never exposes a browse/list/search-all interface; deleting that character makes the exact code fail immediately

## 30. Character Sheet Shell, Portrait & Navigation

These behaviours sit around all twenty sheet tabs rather than belonging to one rules page. They cover the portrait pipeline, section drawer, header actions, direct routes, and recovery from missing data.

### How to test this system

Use one editable character and one read-only character. Open the sheet on phone and desktop widths. Work through portrait changes first, then every section-drawer destination, header action, browser navigation, and refresh.

- [ ] The sheet opens with the character's name as a grey-white page title (`Unnamed Character` when there is no name yet) in the top bar, with the tab name in the smaller red toolbar heading below it, and the parts of the page are spaced the same as on the campaign page (`PageShell`, `TitleToolbar`)
- [ ] An invalid or unreachable character route shows a grey-white page-title heading: `Invalid Character Route` or `Unable to Load This Character`, the latter with a red sentence and two buttons under it (`ErrorPage`, `RouteLoadError`)
- [ ] Upload every supported portrait format, position/crop at each edge, confirm the saved output is square at the intended 256 px size, then refresh and compare the image in the sheet header and Campaign Overview
- [ ] Replace an existing portrait and confirm every visible copy updates; if removal is supported, remove it and confirm the default placeholder returns everywhere without leaving stale cached images
- [ ] Open every one of the twenty sections from the drawer on phone and desktop: the correct title/content becomes active, the drawer closes appropriately, and no prior page's modal or temporary state overlays the new section
- [ ] Switch between tabs on a sheet that has just opened, including Talents, Elite Advances, Psychic, Weapon Training and Experience: the previous tab stays on screen until the new tab is complete, and no loading text appears
- [ ] Throttle the network to a slow connection in the browser's developer tools and switch to a tab that has not loaded: the previous tab stays visible, and after a short moment a dimmed cover with dots lies over everything below the top bar until the new tab replaces it (`PendingOverlay.tsx`)
- [ ] Keyboard, mouse, touch, and swipe navigation select the same sections without double-activation; rapid navigation never leaves two sections active or saves input to the wrong section
- [ ] Browser Back/Forward and refresh from Dashboard → Campaign → Character → section produce a coherent route and a working way back; pending/invalid form text is either deliberately preserved or deliberately discarded with warning
- [ ] Directly open valid Dashboard, Campaign, Character, and onboarding-step URLs in a new tab and after PWA relaunch: each lands on the intended screen after authentication/onboarding gates complete
- [ ] Tap a campaign on the Dashboard: the Dashboard stays on screen and usable, then the campaign page appears complete, with characters, party, sessions and, for the DM, the custom items already filled in, and no loading text appears at any point (`RouteHolder.tsx`)
- [ ] Throttle the network to a slow connection and tap a campaign or character: after a short moment a dimmed cover with dots lies over everything below the top bar, the header menu does not change until the swap, and the new page then replaces the old one complete
- [ ] Reload directly on a character sheet and on a campaign page: the logo screen stays until the page is complete, then the page appears with no "Loading page" or "Loading character" text
- [ ] Block the network after the Dashboard has opened and tap a campaign you have never opened: after 30 seconds the page appears with its "Unable to load" message and buttons instead of waiting forever
- [ ] Header actions appear only on their intended routes and roles (Messages on every page, Settings only on the Dashboard); Settings, Messages, export, release, edit-enable, and navigation controls all target the currently visible campaign/character after rapid route changes
- [ ] Repeat Dashboard → Campaign → a dense Character → a large picker five times: picker search remains responsive, closing it restores the sheet, and later cycles do not visibly slow down or retain stale modal, selection, or route state

## 31. Hard Product Limits

These are the authoritative product ceilings from `constants/productLimits.ts`. Complete the checks as the corresponding client, rules, throttling and bulk-operation enforcement is added. Use disposable data and verify that a rejected boundary attempt performs no Firebase write.

### How to test this system

For each boundary, try the largest valid value and then one unit over it. For rolling-window limits, use controlled timestamps or fake timers rather than waiting in real time. For encoded and nested limits, use generated local fixtures whose byte count, entry count and depth are known before upload.

- [ ] A user can create 10 campaigns in a rolling 24-hour window; attempt 11 is rejected before creation, and capacity returns only as the oldest qualifying creation leaves the window
- [ ] Every device connected to an account shares the same campaign-creation allowance and the same 100-campaign total ceiling (active plus archived); attempt 101 is rejected without creating a document
- [ ] An account accepts at most 10 connected devices; attempt 11 is rejected without creating a device record, and disconnecting one device restores capacity
- [ ] A campaign accepts at most 100 distinct members and 100 characters; the next addition is rejected without changing the existing roster
- [ ] A session accepts at most 100 distinct attendees and 100,000 whole XP; 101 attendees, duplicate attendees, fractional XP and 100,001 XP are rejected
- [ ] Campaign/character names stop at 100 characters, first names at 50, messages at 2,000, chat previews at 500, and session summaries/DM notes at 4,000 each
- [ ] Message history returns at most 100 entries per page, and claim history returns at most 50 entries per page without gaps or duplicates between pages
- [ ] Direct XP-proposal creation and editing are unavailable; a campaign accepts at most 200 custom items, and a custom item accepts at most 50 versions
- [ ] Custom-item definitions reject unexpected fields, wrong field types, names over 100 characters, text over 4,000 characters, encoded data over 100,000 bytes, arrays/maps over 100 entries, and nesting deeper than 8 levels before opening a Firebase write
- [ ] Character import rejects a file over 750,000 bytes before reading or parsing it, rejects missing, unexpected or wrongly typed top-level fields, and no accepted import produces a character document over 900,000 encoded bytes
- [ ] Character data rejects arrays over 200 entries, objects over 100 keys and nesting deeper than 8 levels without altering the saved character
- [ ] Portrait selection accepts only JPEG, PNG or WebP, rejects a source over 5,000,000 bytes before reading it and rejects an encoded result over 350,000 bytes before writing the character
- [ ] Malformed recovery codes, empty or slash-containing document IDs, and unexpected primitive field types are rejected before any Firebase read or write; after surrounding whitespace is removed, the accepted recovery form is exactly `DH-XXXX-XXXX` using uppercase letters or digits
- [ ] Message, session, custom-item and character service calls still reject invalid values when invoked without their normal form; custom-item mutations are also validated again by their protected callable
- [ ] Recovery and device-link code entry allow at most 5 attempts of each kind per device in a rolling 15-minute window, with a clear retry time and no Firebase request after the ceiling
- [ ] Character and campaign deletion run as resumable jobs with an exact pre-confirmation document count and live chunk progress; custom-item propagation/removal runs as resumable jobs with a post-hoc exact count rather than a pre-confirmation total
- [ ] With a Firebase write deliberately held pending, rapidly click or press Enter on campaign create, rename, archive, restore and delete controls: only one request sequence starts, the relevant controls remain busy, and a failed first attempt can be retried
- [ ] Repeat the pending-request test for character creation, import, deletion, claim, release, force assignment and edit-permission changes: only one ownership/audit mutation is produced for the repeated action
- [ ] Submit the same character or portrait update twice while its first write is pending, then submit a genuinely different character update: the duplicate is collapsed, the distinct update is not discarded, and both final values refresh correctly
- [ ] Repeat rapid confirmation for session creation, editing, XP application and deletion, plus custom-item publication and propagation: each action produces one Firebase request sequence and unlocks after either success or failure
- [ ] Rapidly repeat Recovery Code rotation, account creation and device connection while the first request is pending: one rotation, account or connection operation runs; all callers receive the same result, and a failed operation can be retried
- [ ] Launch with a brand-new anonymous identity: exactly one user document is created with onboarding incomplete; launch again as the same identity and confirm startup performs no user write and never adds or refreshes `lastSeen`
- [ ] Open a chat whose unread count is already zero: no reset write occurs; then receive one message, open the chat and confirm one reset is written and no second reset follows the zero snapshot
- [ ] Type continuously for several seconds in Detailed Appearance, Personal History and a legacy plain-text Notes field: the text remains responsive locally, Firebase receives coalesced writes after pauses rather than one write per keystroke, and blur/navigation preserves the final text
- [ ] Type multi-digit Height and Weight values: no write occurs for intermediate digits, blur or Enter commits once, and focusing then blurring an unchanged value performs no write
- [ ] Deliberately store an incorrect `experience.spent`, open the editable character and observe one server-calculated correction of only that nested field; leave the sheet open after the corrected snapshot and confirm it does not loop or write again
- [ ] Open the same stale-XP character in two editable tabs at once: after both server recalculations settle, the Spent XP derived from stored purchases is correct, unrelated XP fields are unchanged, and Firestore records only one committed correction
- [ ] Attempt a purchase whose calculated Spent XP would exceed Total XP and confirm that the complete purchase is rejected without changing the purchased item or `experience.spent`
- [ ] As an editable player, attempt to lower or delete a legacy Rank advance cost and an XP spending transaction; every patch is rejected and Spent XP remains unchanged, while the DM can manage either ledger
- [ ] Apply a session XP award where one attendee has invalid stored purchase data; the complete award is rejected without changing another attendee, the session, or any XP history
- [ ] Open character deletion as a DM: confirmation remains unavailable while the job starts, then shows the exact total document count before enabling deletion
- [ ] Remove a character's usable Recovery Code, then attempt deletion: the interface explains deletion is blocked and no document is removed
- [ ] Delete a character with far more dependent documents than a single batch could hold: the confirm button shows live chunk progress (e.g. "Deleting… (400/1200)") and every dependent document is eventually removed
- [ ] Delete a character while forcing a chunk to fail partway through: documents already deleted in earlier chunks stay deleted; re-arming and confirming again finishes the deletion without orphaning or duplicating anything
- [ ] Open permanent campaign deletion for both an active and archived campaign: the exact combined count for the campaign and all known descendants appears before typed confirmation can complete
- [ ] Seed a campaign deletion with far more descendants than a single batch could hold: typed confirmation still completes, showing live chunk progress, rather than staying disabled above a fixed document ceiling
- [ ] Apply session XP with two attendees: the button reports 3 affected documents; after application, delete the session and toggle XP reversal to see the impact change from 1 to 3 before confirming
- [ ] Corrupt a stored applied session with duplicate, invalid or over-limit attendees, then request XP reversal: the transaction stops before updating a character or deleting the session
- [ ] Open Archive or Update All Copies for a custom item: confirming immediately publishes/archives the item, then propagates to every copy as a resumable job; no preview count is shown beforehand, but the item transition and the final success message ("Updated N copies"/"archived and removed from all characters") both reflect what actually happened
- [ ] Seed more than 100 character documents in a campaign: custom-item propagation and removal complete successfully via the resumable job, rather than being disabled above the old 100-character ceiling
- [ ] Permanently delete an archived custom item: the read-only preflight includes its definition and every version, the callable removes them, and a forced callable failure leaves all documents intact
- [ ] Sign in as a player belonging to one active and one archived campaign: the Dashboard membership query returns the active campaign only and does not display an index-required error
- [ ] Before an approved production index deployment, confirm `firebase.json` points to `firestore.indexes.json`, the reviewed file contains `memberIds CONTAINS` plus `archivedAt ASC`, and the deployment is limited to indexes rather than rules or hosting

## 32. Local Deployment Safety

These checks exercise the repository's offline dependency, credential and build gate. Use only synthetic values when deliberately triggering a failure; never copy a real credential into a fixture. The checker must remain local and must not print the value that caused a match.

### How to test this system

Run each focused command from the project folder. Restore every temporary synthetic fixture after confirming the expected failure.

- [ ] Run `npm run check:secrets` with the current project: it states that it performs no network request or upload, prints only the exact approved Firebase web configuration variable names (never their values), and fails closed on a service-account file without exposing any credential field value
- [ ] Add a temporary ignored environment fixture containing the exact Firebase web configuration allowlist, then try an unapproved or secret-named variable: the public settings are accepted when ignored, while the other variable is rejected by name without its value appearing in output
- [ ] In a disposable fixture directory, add synthetic service-account fields, a synthetic private-key marker and credential-like filenames: each is rejected locally, and neither the synthetic key body nor field values are printed
- [ ] Exercise the supported synthetic GitHub, AWS, Slack and live Stripe token shapes: each produces a blocking path/type finding without echoing the matched token
- [ ] Put a synthetic `DH-XXXX-XXXX`-shaped non-placeholder value in both `tests/` locations (`tests/` and `functions/tests/`) and then in production source: both test fixtures are allowed, the production copy is rejected, and the code itself is not printed
- [ ] Reference a secret-named `VITE_` variable or expose the complete `import.meta.env` object from production source: the checker rejects the browser exposure; the exact Firebase web configuration allowlist and Vite's built-in environment flags continue to pass
- [ ] Run `npm run check:lockfile`, then create disposable direct-dependency drift or a second lockfile: the current lock passes offline, while either inconsistent fixture fails before a build begins
- [ ] Run `npm run check:deployment:local`: it completes the local safety checks, production build, build-inventory check, client tests, Firestore rules tests, Functions unit tests, and Functions emulator tests; no online vulnerability audit runs unless network access is separately approved, and no source or secret is uploaded to an external scanner

## 33. Complete Local Verification

These checks verify the full local test suite without contacting or changing production Firebase. Run them from the project folder against the checked-in configuration and the local `dh-test` emulator project. A focused run is useful for diagnosing a failure, but the completion result comes from the production build and all four test layers.

### How to test this system

Do not deploy between these checks.

- [ ] Run the focused bounded-query, subscription and Messages pop-up tests: disabled queries create no listener, enabling creates one listener, changing/disabling/unmounting cleans it up, a closed Messages pop-up reads no messages, and older messages or claim history are fetched only after their explicit activation
- [ ] Run the focused input-boundary tests: imports, portraits, messages, sessions, character arrays, custom-item values and bulk counts accept their exact maximum valid values, while the first oversized value is rejected before a Firebase write
- [ ] Run the focused Firestore rules tests: direct client writes to custom-item definitions and versions are denied for players and DMs, while existing authorised reads remain available; direct client campaign creation/deletion is also denied
- [ ] Run the custom-item Functions tests: a member can atomically create a validated draft and version, save a draft, and callers without campaign access are rejected
- [ ] Run the duplicate-submission, batch/preflight and XP tests: identical in-flight mutations share one operation, 440-document atomic work succeeds while 441 is stopped before a batch, stale `experience.spent` converges to the server-calculated purchase total, players cannot alter the legacy Rank or spending ledgers, and real-emulator adjustments, session awards and reversals remain atomic
- [ ] Run the Firebase configuration test: the CSP still permits the app's required Firebase/Auth, image, frame and worker destinations without unsafe script execution; the build hook, SPA rewrite, service-worker revalidation and immutable hashed-asset caching remain intact
- [ ] Run `npm run test:all` after a batch of test edits, then run `npm run check:deployment:local` before deployment: all four test layers and the complete local deployment gate pass without changing production Firebase

---

## 34. Elite Advances and Alternate Ranks

Alternate Rank selection, packaged Elite Advances, missed-rank purchases and GM-approved purchases.

### How to test this page

Use a Cleric approaching Rank 4 and a separate Cleric who has already selected Black Priest of Maccabeus. Test as both the owning player and the GM. Record XP, Insanity, Toughness and Fellowship before each purchase, then leave the page, return and refresh.

- [ ] Rank Up offers Black Priest of Maccabeus from Rank 4 onwards, records the selection once and continues the character's underlying Cleric rank progression
- [ ] After Black Priest replaces a normal Cleric Rank, Experience displays Black Priest on that Rank card while later underlying Career progression still works
- [ ] Skills, Talents, Faith Talents and Weapon Training use the Black Priest advancement table and printed costs; ordinary Career pickers do not expose advances belonging only to the replaced normal Rank
- [ ] The Abilities drawer lists Elite Advances alphabetically between Talents and Traits
- [ ] Add Elite Advance opens one picker with Special, Skills and Talents categories
- [ ] Encarta Maleficarum appears in the normal Special picker only after Black Priest of Maccabeus has been selected
- [ ] Encarta Maleficarum costs 500 XP and requires three recorded values from 1 to 5: Insanity gained, Toughness reduction and Fellowship reduction
- [ ] Buying Encarta Maleficarum creates one Elite Advances card, adds the recorded Insanity, applies both Characteristic reductions and adds 500 XP to the current rank ledger
- [ ] Encarta Maleficarum grants Forbidden Lore (Ordos: Malleus) and Insanely Faithful with Elite Advance provenance
- [ ] Removing Encarta Maleficarum removes its grants and Characteristic reductions, and subtracts only the Insanity recorded for that purchase
- [ ] Skills and Talents from the replaced normal rank do not appear as missed-rank options until the character reaches the following Career rank
- [ ] Each missed-rank Skill or Talent costs its printed normal-rank price plus 50 XP
- [ ] A Skill bought through Elite Advances appears on Skills with its source and exact cost; it does not remain as an Elite Advances card
- [ ] A normal Talent bought through Elite Advances appears on Talents with its source and exact cost; it does not remain as an Elite Advances card
- [ ] A Faith Talent bought through Elite Advances appears on Faith Talents with its source and exact cost; it does not remain as an Elite Advances card
- [ ] Buying a Talent that requires an acquisition form from the Elite Talents All list opens the same form used by the normal Talents page and does not save before that form is completed
- [ ] The All list on the Elite Skills and Elite Talents pages and the All tab of Add Trait are browse-only for a player and purchasable only by the GM
- [ ] A GM-entered All list Skill or Talent cost of 0 XP is accepted and adds exactly 0 XP to spent XP
- [ ] Lowering or removing a Skill tier removes the matching Elite Advance provenance and XP record
- [ ] **Autofill, Android:** the three 1 to 5 value fields on the Encarta Maleficarum form each show no autofill suggestion row above the keyboard (`ElitePackagesTab.tsx`)

**Watch for:** the replaced rank must not leak into the normal missed-rank list early. Direct Skill and Talent purchases belong on their normal pages, while only packaged advances remain on Elite Advances.

## 35. Shared Card and Picker Layout

The same kind of element looks and behaves the same in every picker and card.

### How to test this system

Open each picker with the sheet editable, and again read-only where a View button exists. Repeat in a narrow window and a wide one, with a mouse for the hover checks.

- [ ] In the Gear, Consumables, Drugs, Cybernetics, Archeotech, Armour and Force Field pickers, each row shows the name with its information icon, then a row of chips, then any labelled lines such as Duration, Qualities and Rules, with the same small gap above each part (`PickerCard.tsx`, `OwnedEntryRow.tsx`)
- [ ] In the Gear, Consumables, Drugs, Cybernetics, Archeotech, Armour and Force Field pickers, every row has an information icon beside its name that opens "No description recorded." when nothing is recorded, and a custom item shows its status badge beside the name with no separate Custom chip (`PickerCard.tsx`)
- [ ] In the Armour and Force Field pickers a reference row shows its Qualities line and its Rules line from the piece's notes when it has them, and in the Cybernetics picker a reference row shows its Rules line, except the Concealed Weapon Bionic (`OwnedEntryRow.tsx`)
- [ ] The arrow shows on an Armour, Force Field or Cybernetics reference row, which opens a second screen, and on an Archeotech row that asks for a GM cost, and on no other row in those pickers (`PickerCard.tsx`)
- [ ] Every picker's custom action reads `Add Custom` followed by the thing's name in Title Case, with a drawn plus icon and no typed plus, and its name matches the form it opens: Item, Archeotech Item, Consumable, Drug, Piece, Force Field, Cybernetic, Ranged Weapon, Melee Weapon, Shield, Grenade or Mine, Minor Power, Major Power, Trait, Minor Mutation, Major Mutation, Malignancy, Disorder, and Trauma; the two Integrated Weapons buttons sit side by side and each label fits without breaking the layout (`PickerCustomAction` in `PickerModal.tsx`)
- [ ] The weapon upgrade, armour upgrade and ammo pickers show each description behind the information icon and print none in the row (`EntryCell.tsx`)
- [ ] In the Life-critical Removals list, the Archeotech item type list and the Assign to player list, the small text line under each card's name sits the same distance below the name as a line in any other card (`PickerRowParts.tsx`)
- [ ] The Psychic window that asks how to buy a power has its cards the same distance from the window edge as every other card list (`PickerModal.tsx`)
- [ ] A drug with no recorded weight is added with no weight, and the Drug picker rows never add a weight of their own (`DrugsTab/index.tsx`)
- [ ] Passive chips using a named `Chip` colour use the shared size and shape from `Chip.tsx` with matching `500/50` border, `500/10` fill and `300` text; slate and XP use that palette, while source abbreviations use the matching source colour and the code font
- [ ] DM authority and Immutable on the Admin tab, and Read-only on the Experience tab, use the same slate Chip as every other passive slate label (`Chip.tsx`)
- [ ] Chips on primary cards, rows, pickers and top-level metadata use the normal size and wrap when space is tight; only chips inside ammunition, magazine, attachment and upgrade content use the small nested size (`Chip.tsx`, `StatChip.tsx`, `ItemMetaChips.tsx`)
- [ ] Removing an attendee or a weapon quality immediately removes its chip from the unfinished form without opening a confirmation pop-up; every close control is announced as `Remove` followed by the chip name (`RemovableChip.tsx`)
- [ ] Removing a Background quirk opens Remove Quirk, makes no change before confirmation, shows waiting dots after confirmation, stays open when the save is refused and closes only after success (`RemovableChip.tsx`, `RemoveEntryModal.tsx`)
- [ ] Psychic discipline statuses and every Weapon Training group or exotic pill use the same compact GlowChip size and active or inactive colour treatment; available purchases pulse, trained and granted choices are active, and Talent-granted Exotic Weapon Training is passive rather than a disabled button (`GlowChip.tsx`)
- [ ] XP costs in the Talent, Skill, Elite Advance and option pickers, prices on every item, Owned and Draft tags, the roll chip, the Archeotech label and the session +XP badge all show the same amber (`Chip.tsx`, `ItemMetaChips.tsx`, `RollChip.tsx`)
- [ ] Weight and per-quantity chips show the lighter grey beside the coloured availability chip, and "Tech-Priest Only" shows red like "Adeptus Mechanicus Only" (`sourceStyles.ts`)
- [ ] On weapons, Las is red on both the type chip and the ammo chip, Launcher is yellow on both, Exotic is fuchsia on class, type and ammo including grenades, and SP weapons and Solid Projectile ammo are both teal (`weaponHelpers.ts`)
- [ ] Quality chips on Archeotech items show Poor red, Common grey, Good green and Best amber (`craftsmanship.ts`)
- [ ] Skill rows show Untrained red, Trained orange, +10 sky and +20 green, with Basic in teal and Advanced in purple (`SkillRow.tsx`)
- [ ] Session cards show "+XP" in amber and "XP Applied" in green, and the Loaded label on a Ranged magazine and on an ammo row is a green chip (`SessionCard.tsx`, `RangedCard.tsx`, `AmmoEntryRow.tsx`)
- [ ] Rank card entry kinds, Faith Talent groups and Custom Item Library filter chips use the same lighter chip look, with the active filter red (`ExperienceTab.tsx`, `faithTalentGroups.ts`, `CustomItemLibraryAdmin.tsx`)
- [ ] Hovering a row in an editable picker turns its name white and lightens its box together; in a read-only View picker neither changes (`PickerCard.tsx`)
- [ ] A row that is chosen or not chosen, such as a Career, Homeworld, Divination, Gender or advance scheme row, is announced as pressed or not pressed by a screen reader, and a row that only acts is not (`PickerCard.tsx`)
- [ ] Every skill in the Add Skill pickers is a closed card with its name once and the information icon; tapping the header chooses it and the chevron opens it to show the source, XP cost, characteristic with Total, Basic or Advanced and Untrained chips, with Gained from and Talent effects as labelled lines in the standard colours, in the Basic and the Advanced pickers alike (`SkillRow` with `preview`)
- [ ] In the Mutation, Malignancy, Disorder and Trauma pickers the information icon beside the name opens the full description and modifiers, there is no separate Rules line, and the arrow shows only when a roll, severity or option screen follows (`MutationPicker.tsx`, `CorruptionMalignancyPicker.tsx`, `InsanityDisorderPicker.tsx`, `InsanityTraumaPicker.tsx`)
- [ ] In the Talent and Trait picker every row has an information icon, a custom item shows its status badge with no Custom chip, Prerequisites show as a labelled line, and the arrow shows only on a row that needs another step (`TalentPickerModal.tsx`)
- [ ] In the Elite Packages pop-up the Prerequisites and Available through lines show as labelled lines and each row has an information icon (`ElitePackagesTab.tsx`)
- [ ] The Psychic route cards, the Skills picker category rows, the Archeotech type chooser rows and the Cybernetics installation side rows show the arrow (`PickerCard.tsx`)
- [ ] Standard picker cards and compact picker cells use the shared borderless navy `#131D34` row surface, with a lighter slate fill for selected and hovered options. A row’s name, information icon and chips retain their shared layout, and a forward arrow appears only on a card that opens another screen (`PickerCard`, `AccordionCard`, `EntryCell`).
- [ ] Flat owned-entry cards such as Malignancies and Mutations use the shared borderless slate surface and keep their usual padding, chips and actions. Cards with the explicit Archeotech tone retain their amber treatment (`CharacterEntryRow`).
- [ ] Picker rows have a 6px gap on a phone and 8px gap on a wide screen. The left and right edges of the list align with the popup header divider (`PickerList`, `DividedList`, `uiPickerListPadding`).
- [ ] Short option pickers such as Advance Scheme have equal gaps between the header divider and the list, and between the last row and the bottom edge. Both gaps are 24px on a phone and 28px on a wide screen (`OptionPickerScreen`, `uiCompactPickerListPadding`).
- [ ] The Mutation, Malignancy, Disorder and Trauma pickers show flat cards with their roll or type chip, no chevron and no Notes line, and a Disorder shows no severity chip until you choose one (`CorruptionEntryRow.tsx`, `InsanityEntryLists.tsx`)
- [ ] The Ammo picker and the weapon and armour Upgrade pickers show the same small box as the sheet, with the name, the cost chips and a Rules icon, no loaded dot, Remove, weight or counters, and an ammunition type already on the weapon is dimmed and cannot be chosen (`EntryCell.tsx`)
- [ ] Tapping the Rules icon in an Ammo or Upgrade cell in a picker opens the rules and does not choose the cell
- [ ] A long item name wraps onto a second line with its info icon beside it, and no name is cut with an ellipsis
- [ ] Pressing the info icon on any row opens its pop-up and does not select the row
- [ ] The weapon and armour Add upgrade pickers show each upgrade's name, chips and description, with no "applies to" line
- [ ] The Ammo picker and the option lists on custom forms show costs, availability and Owned tags in a chip row below the name, never to the right of it (`AmmoPicker.tsx`, `OptionPickerScreen.tsx`)
- [ ] A Mutation, Malignancy, Disorder, Archeotech type, Archeotech row that needs GM input, a text entry Talent row and a Talent row that opens an acquisition screen show no arrow, while Elite Advance kind rows, Skill category rows, Psychic menu rows, Talent rows with a choice list and Trauma rows with options keep it (`PickerModal.tsx`)
- [ ] Every form opened from a picker, including roll entry, custom items and psychic powers, severity, Elite Advance Buy, assigned costs, specialisation, Talent, Trait and Homeworld acquisition, Gender Other, Appearance colour and craftsmanship, uses `CustomFormShell`. The Close cross returns to the preceding list; the form's Cancel or Back button takes its assigned return route.
- [ ] The Appearance Other and colour forms use the same narrow width, label gap, compact body and footer padding, inset divider and equal action buttons as Edit Display Name. Save is on the left and Cancel on the right, with no Required note because entering text is optional (`CustomFormShell`, `FormField`).
- [ ] All editable form pop-ups use the shared form footer. Enter submits a valid form unless focus is in a text area or on an action button. Invalid and saving forms cannot submit, and a promise-returning submit stays busy until it finishes. Mandatory Complete Background has Continue and Return with no header close control or backdrop/Escape dismissal (`CustomFormShell`, `CustomFormFooter`).
- [ ] The Exotic Weapon Training list opened from the Weapon Training tab shows the Close cross and no Back arrow, while the Attendees list keeps Back because it opens from the session form
- [ ] The assigned-cost screens in the Gear, Archeotech and Implant pickers return to the list from both the Close cross and the Cancel button (`AssignedItemMetaScreen.tsx`)
- [ ] The Gear, Consumable, Archeotech and Implant assigned-cost screens use the shared form layout, retaining their titles, explanations, cost validation, Close cross and Cancel. The Implant screen still goes on to its side, craftsmanship and weight steps (`useAssignedItemPick.ts`, `AssignedItemPickScreen.tsx`).
- [ ] The Gear, Consumable, Drug, Implant, Armour, Force field and Archeotech pickers use the owned-card layout within their picker rows: a tap on the header chooses it, the chevron opens it, and an opened card shows the same chips and lines as the owned card with no Remove, Equip, Wear, Install or Activate button (`OwnedEntryRow.tsx`)
- [ ] A variable-cost Gear, Implant or Archeotech item shows its "assigned on add" note inside the opened card, and a custom Archeotech weapon, grenade or mine shows its draft or published word on its card in both the picker and the Archeotech tab
- [ ] In the Gear, Implant and Archeotech pickers an item whose cost or rarity is assigned on add shows the word "Varies" in its opened card, and the owned card shows the cost that was assigned
- [ ] An Armour, Force field or Implant list card shows no Craftsmanship line until a craftsmanship is chosen, while a custom item shows its stored one
- [ ] A Mutation or Malignancy list card shows no roll chip before it is picked
- [ ] Every cost chip reads "₮" and the number with no word "Thrones", for example "₮ 500", "₮ 10,000+" on Kataline Malmsey and "₮ 20+" on the Cylinder, and an item with no listed cost reads "₮ —"
- [ ] The Talents, Traits, Skills, Elite Advances and Psychic route rows use the same spacing, and their prerequisite lines match the grey of other description lines
- [ ] Expanding cards, which are talent and trait groups, skill groups, the XP rank card, career purchase groups and Archeotech items with a description, expand and collapse from the header, show the lighter hover and the press effect, and keep their opened content inside the same card (`AccordionCard.tsx`)
- [ ] Talent group, Trait group, Skill group and Career purchase group names are medium weight, wrap onto a second line on a narrow phone instead of ending in an ellipsis, and turn white when the header is hovered (`AccordionCard.tsx`)
- [ ] The opened area of a group card has the same padding as a weapon card's opened area, with no line across its top, and the cards inside keep a small gap between them (`AccordionCard.tsx`)
- [ ] Each group header and Rank card header is announced as "Expand" or "Collapse" followed by its name and "details", and the Rank card's toggle controls its opened area (`AccordionCard.tsx`)
- [ ] On a narrow phone the Rank card shows the Card Spent total beside the rank name with the chevron at the end, nothing overlaps, and the current Rank card keeps its red outline (`AccordionCard.tsx`)
- [ ] Every weapon card starts collapsed when a tab opens, including equipped weapons and the Cybernetic weapon card, and equipping or unequipping a weapon does not open or close its card (`AccordionCard.tsx`)
- [ ] The owned Companion card starts collapsed, and in the Add Companion picker the card header has the same padding as a weapon card and its opened area has no line across its top (`AccordionCard.tsx`)
- [ ] Skill, Talent, Trait and Elite Advance cards start collapsed and show the name, information icon, badges, Upgrade and Remove in the closed header; opening one shows its chips and its labelled lines, including Notes (`OwnedEntryRow.tsx`, `AccordionCard.tsx`)
- [ ] Tapping a Companion, Psychic power, Ranged weapon or Melee weapon card in a picker shows a spinner in place of the expand chevron while the choice saves, and a second tap during that time does nothing (`AccordionCard.tsx`)
- [ ] Every row in the Ranged weapon picker shows an information icon beside its name, with the empty message when the weapon has no description, and tapping a row chooses it while the chevron expands it (`RangedPicker.tsx`)
- [ ] The filter buttons in the Ranged, Melee, Psychic power and Insanity pickers show centred words inside the shared bordered filter control, have no arrow and sink slightly when pressed (`FilterButton.tsx`).
- [ ] Every simple picker field, including the Insanity custom disorder Type, weapon Qualities, Talent choices and Background Appearance selectors, uses the shared borderless tile, a 44px minimum height, a red right chevron and left-aligned text. Enabled fields show the slate hover fill, press feedback and red keyboard focus ring; disabled fields dim and hide the chevron (`PickerField.tsx`).
- [ ] Every text box where you type shows the same dark fill and grey border, and a red border when you click into it, including the GM message box, the custom ammo name box, the typed DELETE box in a delete pop-up, the quantity editor on Gear, Drugs and Consumables, and the characteristic Base box (`fieldStyles.ts`)
- [ ] The Characteristics base box and the weapon quality Value box are the same narrow width; the custom ammo name box is the large size and Add is as tall as it; the custom armour AP and Protection Rating boxes and the psychic range box fill their place (`fieldStyles.ts`)
- [ ] The Party and Notes search boxes fill the row beside Create Character and Add Note, each button as tall as the box, on a phone and on a wide screen; with no notes, Add Note stays at the right
- [ ] Rows of buttons that do not fit across a narrow phone move onto a second line instead of running off the edge, and the weapon quality and attendee Add buttons stay on the same line as their field (`uiButtonRow`)
- [ ] The top bar, page toolbar, card and toast buttons stay side by side at the right edge and never stack, including on a narrow phone and beside a long toast message (`uiInlineRowEnd`)
- [ ] Shared text and picker fields leave the same 10px gap below their blue labels (`uiFieldLabelGap`); compact captions, field descriptions and error text use the smaller shared gap (`uiUnderLabel`).
- [ ] Multiline fields use 12px horizontal and 8px vertical padding at every screen size (`uiMultilineFieldPadding`). Detailed Appearance shows four lines and the placeholder “Use this space to describe your character’s appearance in more detail.” when empty. Personal History shows three lines and the placeholder “What shaped your character, and how did they come to serve the Inquisition?” when empty.
- [ ] Delete on an archived custom item opens the Delete Custom Item pop-up, shows how many documents it affects or why it cannot be done, keeps Delete Permanently off until DELETE is typed and the check passes, and stays open when the delete fails (`CustomItemAdminRow.tsx`)
- [ ] The characteristic Base box shows a red border when its value is invalid, and the not-allowed cursor when the sheet is read-only
- [ ] The Back buttons in the Gender, Appearance trait, Implant and assigned cost screens, are grey outlined buttons that shrink slightly when pressed and show a red ring when focused (`Button`, `neutral`)
- [ ] The Campaign options menu rows Import JSON, Repair Character Summaries and Repair Session Summaries are full-width buttons with centred words, show moving dots while they work, and Import JSON opens the file chooser (`CampaignOverview.tsx`)
- [ ] In every pick-one row, which covers the craftsmanship rows in the weapon, armour, force field, implant and integrated pickers and the custom item forms, the Archeotech and Armour piece location rows, the Psychic power form rows, the Career starting choices and the weapon profile buttons on the Ranged and Melee cards, an unselected button has a dark fill, grey border and dim text that brighten on hover, the selected button shows its own colour, and every button shows a red ring when focused (`ToggleButton.tsx`)
- [ ] The Origin selector in the custom item forms looks the same as the other pick-one rows (`toggleButtonClass`)
- [ ] Every text size follows the named steps: a phone shows the phone size and a screen 1024 pixels wide or more shows the larger size, on the header name, the toast, the offline strip, the side menu rows, the splash tagline, the Vitals adjustment notes, the Weapon Training notes, the error messages, the quantity counters and the Experience rank row (lines that were one size at every width now grow on a wide screen)
- [ ] The information button's "i" is not clipped at the wide-screen size, and the counters in the ammunition cells and the stat chips still fit their boxes
- [ ] The small pick-one buttons in the custom item forms and on the weapon cards are about 4px wider each side than before, and the craftsmanship buttons in the pickers are taller on a phone and unchanged on a wide screen (they share the `Button` sizes)
- [ ] Every pick-one button (the craftsmanship, weapon profile, origin and starting choice rows) is medium weight, so the buttons in the custom item forms are slightly bolder than before
- [ ] Text everywhere still shows in the app font, including chips, numbers, text boxes, the recovery code box and the ID text on the Admin tab, with no change after the typed font setting was removed
- [ ] The Settings pop-up terms (Device, What happens, Account data), the red warnings on Vitals and the bold names in the Claim and Explosive Mishaps text read the same as before
- [ ] Every pop-up body has the same padding (the QR, Complete Background and Startup error pop-ups included), and the welcome screen's cards match: the QR pop-up is 4px tighter, and the Complete Background pop-up is 4px narrower at each side on a wide screen
- [ ] Every centred message has the same room above and below: the chat errors and empty messages, the Skills tab message, the "Failed to load this tab" message and the picker empty message, with the chat messages inside the inbox no longer given extra side room
- [ ] The top bar's side padding lines up with the page below it, on a phone and on a wide screen
- [ ] The side menu rows, the header menu and the toasts have the shared padding (slightly more on a wide screen), and the filter and picker custom action buttons are slightly shorter
- [ ] The Elite advance bulleted lists, the card bodies, the XP totals and the characteristic cells look the same as before
- [ ] Every section heading and heading row (Stats, Location Summary, Combat Status, the Background headings, the two Companions sub-headings, and the Add button rows on Talents, Faith Talents, Traits and the Elite tabs) has the same large gap before its content as the Dashboard headings
- [ ] Picker prompt lines ("Select weapon craftsmanship:"), the Vitals label rows and the small notes under names, values and labels use the shared small and normal gaps, and look slightly tighter than before
- [ ] The adjustment notes beside Characteristics and Vitals values, and the info icons on the Background and Psychic tabs, sit the same distance from what they follow
- [ ] Every "No ... recorded" and "None fitted" line reads the same as before in every tab, small inside the weapon and armour cards and body size elsewhere, with no new gap above it
- [ ] Every small icon button is the same 32px square: the close buttons, the title bar action buttons, the toast copy and dismiss buttons, the Scroll to top button and the side menu button (the side menu button is 8px smaller than before, and the Scroll to top and toast buttons are 4px smaller on a wide screen)
- [ ] The portrait picture, the chat avatar and the error circle are one size, 48px and 56px on a wide screen, and the error circle is smaller than before
- [ ] Every pop-up is at most 85 percent of the screen height: the custom item forms are shorter, the Info pop-up is taller on a phone, the chat window is taller on a wide screen, Complete Background is shorter, and the picker lists keep their one fixed height
- [ ] The counters (quantity buttons and typing boxes, and the Stepper) stay one size at tablet and wide widths. The shared Stepper is a 36px slate tile with borderless red buttons and inset grey dividers on Corruption, Insanity, Vitals and Armour. Check that values and buttons fit at each width.
- [ ] The stat chips and the grenade box share one least width, long values in the stat chips still fit, and the information icon is 16px with nothing clipped
- [ ] The welcome screen, the loading screen and the first page fill the visible area of a phone's browser tab, and every loading placeholder in the sheet tabs and the campaign sections is the same height
- [ ] The Background Appearance picker fields and measurement controls use the same 44px minimum height (`uiTouchHeight`).
- [ ] The three-tab bars (Armour: Worn, Stowed, Force Fields, and Corruption: Malignancies, Minor Mutations, Major Mutations) use the same text size as the two-tab bars with the narrow side padding of the four-tab bars, and "Malignancies" still fits on one line on a small phone
- [ ] The empty-message lines in the chat (nobody has claimed the character) and in the pickers have the same side room, a little less on a phone in the chat and a little more on a wide screen in the pickers
- [ ] The movement mode cells in Characteristics (Burrow, Fly, Hover) are as tall as the Half, Full, Charge and Run cells above them, and a long name still reads well in three columns
- [ ] The unread count badge is slightly wider on a phone, and the ammunition and upgrade rows sit 4px nearer their card's side
- [ ] The welcome page has more room above its card when the card is taller than the screen, and the title bar's line sits 4px closer to the title on the sheet and the campaign page
- [ ] Every icon beside its word, in the buttons, chips, tags, Vitals labels and counters, has the same small gap, 2px wider than before in the buttons and chips
- [ ] The label over each shared text box and picker field, including the Background labels, uses the 10px form field gap. The compact Points and Psy Rating captions keep their own shared label gap.
- [ ] On the Background tab the name above its roll and source chips sits 2px closer, and the small stacks of two lines (the Thresholds lines, the Confirm question, the Clips counter) look even
- [ ] The pictures and boxes beside text (the chat inbox row, the portrait upload, the character rows, the toast and the checkbox row) still have the same gap as before
- [ ] The two upgrade chip rows on the Armour tab and the weapon cards have a slightly wider gap, the route error page buttons sit closer, and the Rounds and Clips counters sit closer together
- [ ] The error page's circle has a thin one pixel line like the avatars, and the top bar blurs what scrolls behind it by the same amount as the toast, less than before
- [ ] The avatars, the portrait badge, the unread badge, the ammunition dot and the timeline bar look the same as before, and the side menu, the header menu, the pop-ups, the toast and the picker custom button keep their thin lines
- [ ] The lines above the rows of a list (the accordion rows, the stacked entry rows and the lined cells) show on every row but the first, the Experience ledger shows no line under its last entry, and the recovery code still shows a slashed zero
- [ ] The game text reads in UK spelling where it was changed: Cauterises on the weapon qualities, metres and licence in the weapon descriptions, neutralising, synthesised, appetising, civilised and stabilisation in the consumable, drug, gear, homeworld and weapon descriptions
- [ ] The header Home and Back link, the Options button (a gear picture), the section menu button, the inbox button, and the scroll to top button all have no outline and the same red icon as the Add and Edit buttons, shrink slightly when pressed, and show a red ring when focused (`IconButton`, `uiIconButton`, `uiIconButtonBorderless`)
- [ ] Every icon button is a square, and the section menu button is a 40px square, a little larger than the 32px others
- [ ] The scroll to top button keeps its floating position and shadow and shows a dark fill behind its red icon
- [ ] Every card you tap to open or choose lightens its header and turns its name white on hover, sinks slightly when pressed, and shows a red focus ring, including the Grenade, Shield, Archeotech, Companion, Psychic power, Skill, Melee and Ranged cards and the Ranged picker rows (`CardOverlayButton`)
- [ ] A card that is held open or cannot be tapped, such as a Skill row outside a picker, shows no hover tint and keeps a plain name
- [ ] Choosing a companion in the Companion picker still shows a spinner and the waiting cursor on that card until it saves
- [ ] No text in the app appears in italics
- [ ] Every required marker is the same red asterisk, in the custom item forms, the Device Name labels, the Insanity severity label and the Required note, and a screen reader skips it (`RequiredMark.tsx`)
- [ ] Every card, inner box, text box, button, toggle, chip, pop-up and window has the same rounded corner, including the Create Character window, the character sheet's stat and Vitals boxes and the Messages box; only circles, pills and the very small boxes (quantity step buttons, advance squares, Psy Rating square, the 16px checkbox box) keep their own shape (`shapeStyles.ts`)
- [ ] Names and ordinary values use the app's light grey. Section headings use the red accent, and form labels and small metadata labels such as Attendees, Current rank and Card spent use the shared sky blue (`colourTextPrimary`, `uiSectionHeader`, `uiFormLabel`, `uiTextMeta`).
- [ ] Rule names inside info modals, such as a weapon special rule, an armour rule, a Malignancy roll and an Insanity type, show in sky blue above a description that matches every other description (`uiRuleName`, `uiTextDescription`)
- [ ] Every divider line inside a card, drawer or modal is the same grey, including the lines inside the Insanity and Corruption panels (`colourDivider`)
- [ ] The title bar, picker search and filter rows, and side menu header use the shared edge padding. Form footers, including Complete Background, use the shared compact form footer padding (`uiPanelEdgePadding`, `uiCompactPopupFooterPadding`).
- [ ] The grey line above each section inside a card leaves the same small gap under it, including the lines in the Insanity and Corruption panels, under the weapon cards' chip rows, above a Quantity row and above the Rank Progression buttons; the chip rows under Ranged, Melee, Grenade, Shield and Archeotech cards sit the same distance below the card text as the chip rows on the Companions tab (`uiDividerSection`)
- [ ] The Armour Location Summary and Explosive Mishaps tables use the same heading style, slate-200 body text, slate-700 heading and row dividers, and vertical cell spacing; neither table row shows a hover state (`tableStyles.ts`)
- [ ] Opening the section navigation shows a black, blurred backdrop; pressing that backdrop closes the drawer, and the backdrop fades out over the same 300 milliseconds as the drawer slides closed (`DrawerBackdrop.tsx`)
- [ ] The section drawer, toasts and offline banner stay above the drawer's backdrop, header menus, toasts and the offline banner stay above a page loading cover, and card loading covers, card actions and expand controls stay above only their own card or panel (`layerStyles.ts`)
- [ ] The section drawer category, group, back and page rows have the same height, padding, hover, press and red focus ring; category, group and back arrows stay on the right, and the current page differs only through its red text (`SectionDrawerRow.tsx`)
- [ ] A drawer group row slides in its own panel with a Back row named after the group and the group's pages below it; Back returns to the list it came from, choosing a page closes the drawer, and the close cross and Escape close it from any level (`SectionDrawer.tsx`)
- [ ] While the section drawer is open, dragging on the dimmed area or past the end of the drawer's list does not move the page, on a phone and on a computer (`SectionDrawer.tsx`)
- [ ] With a computer keyboard, Tab stays inside the open drawer, reaches only the list in view, follows into each sub menu and back, and closing returns to the menu button (`SectionDrawer.tsx`)
- [ ] Opening a sub menu slides it in from the right beside the list leaving, with no moment where the two sets of words lie on top of each other; going back slides the same way in reverse (`SectionDrawer.tsx`)
- [ ] Closing the drawer from a sub menu, or choosing a page there, slides the drawer away with that sub menu still on it, and the next opening starts at the main list (`SectionDrawer.tsx`)
- [ ] With the device offline, the amber strip stays bright above the open drawer and its backdrop (`OfflineIndicator.tsx`)
- [ ] The Elite skill and Talent pickers no longer list an advance your career already sells at that same tier right now, still list a dearer one, and never list a "+10" or "+20" without the tier below (`eliteAdvanceAccess.ts`)
- [ ] Removing an owned Elite package also removes the skills, Talents and weapon training bought through it and frees their XP, and it opens an explanation with numbered steps when a higher tier bought another way needs lowering first (`eliteAdvanceRemoval.ts`)
- [ ] Abilities, then Elite Advances, then Packages opens the Elite Packages page; Add Elite Package opens a pop-up on its Unlocked tab, and swiping or tapping switches to All, with the search text kept (`ElitePackagesTab.tsx`, `EliteUnlockedAllPicker.tsx`)
- [ ] On the All tab a player can look at every package but cannot pick one, and the DM can buy it with the usual rolls screen (`ElitePackagesTab.tsx`)
- [ ] Abilities, then Elite Advances, then Skills lists one card per skill tier an Elite Advance bought, with the same chips as the skill card, a Notes line, and only Remove; removing a lower tier while a higher one exists opens numbered steps (`EliteSkillsTab.tsx`, `EliteSkillCard.tsx`)
- [ ] Abilities, then Elite Advances, then Talents lists the Talents and weapon training groups an Elite Advance bought; Add Elite Talent opens on Unlocked, tapping an Unlocked row buys it at its fixed cost, and the All tab hides what Unlocked offers, including the unlocked choices inside a Talent with choices (`EliteTalentsTab.tsx`, `TalentPickerModal.tsx`)
- [ ] **Autofill, Android:** the XP Cost field on an All-list purchase on the Elite Skills and Elite Talents pages shows no autofill suggestion row above the keyboard (`EliteSkillsTab.tsx`, `TalentPickerModal.tsx`)
- [ ] On a phone, swiping or tapping from Unlocked to All in the Add Elite Skill, Add Elite Talent, Add Elite Package and Talent pop-ups shows no flash or pop-in, and the pop-up keeps the same height on both tabs (`SwipeTabPanel.tsx`)
- [ ] An empty Unlocked or All list shows its message inside the swipe area, and swiping over the message still changes tab (`EliteUnlockedAllPicker.tsx`)
- [ ] The Ranged, Melee, Explosives and Shields sections and the Items and Consumables sections swipe and show side by side on large screens exactly as before (`SwipeTabPanel.tsx`)
- [ ] The Add Skill pickers, Add Talent and Add Faith Talent show no Show all button and list only what the career sells; a DM buys anything else from the Elite Skills and Elite Talents All lists (`AddSkillModal.tsx`, `TalentPickerModal.tsx`)
- [ ] The skill card on the Skills tab and the Elite skill card show the source chip, as the Add Skill pickers do (`SkillRow.tsx`, `EliteSkillCard.tsx`)
- [ ] In the Elite Skills, Elite Talents and Elite Packages pop-ups every card starts closed; tapping the header buys or chooses it and the chevron opens it to show the XP cost with the Prerequisites, Unlocked by, Missed rank or Available through lines, and the Elite skill card shows the skill's current total and its tier in the tier colour (`EliteSkillsTab.tsx`, `EliteTalentsTab.tsx`, `ElitePackagesTab.tsx`)
- [ ] A player can open the cards of the All list in the Elite and Talent pop-ups but cannot choose one; only the DM can
- [ ] A custom trait card in the Add Trait pop-up shows its Draft or Published word and the creator note on a Notes line, and none of the picker cards shows a Remove button or a personal Notes line
- [ ] Opening Add Talent, which draws about 250 cards, is quick enough on a phone and typing in the search box does not lag (not measured)
- [ ] Add Trait opens on an Unlocked tab with a swipeable All tab; All lists the traits the career does not sell, leaves out one that Unlocked already offers, and hides the choices Unlocked offers inside a trait with choices (`TalentPickerModal.tsx`)
- [ ] On the All tab of Add Trait a DM buys with a typed cost, a player can look but not buy, and custom campaign traits are listed on All only (`TraitsTab.tsx`)
- [ ] Add Trait keeps one height on both tabs, shows no Back arrow, returns to the tab a trait was picked from after a choice, text entry or cost screen, and shows no tabs for a character with no career (`TalentPickerModal.tsx`)
- [ ] On staging, leave the app untouched for ten minutes, open a character sheet, then read the `patchCharacterField` log: it shows one `wake-up` line with `cold: true`, and a later wake-up shows `cold: false` (`protectedCallable.ts`)
- [ ] Opening several pickers within five minutes of the first adds no further `wake-up` log lines, and opening one after five quiet minutes adds one (`serverCalls.ts`)
- [ ] The first purchase after a long quiet spell is not noticeably slower than the ones after it, and a signed-out or offline browser sends no wake-up and shows no error (`serverWakeUp.ts`)
- [ ] Every other server action still works after the move onto `serverCall`: create a campaign, claim and release a character, link a device, start and close a session, send a message and delete an account on staging (`serverCalls.ts`)
- [ ] On staging, opening each of these writes a `wake-up` log line for only its own jobs: the Create Campaign form, the Claim a Character form, a campaign's Manage window and then its Delete confirmation, a character's Manage window and then its Delete confirmation, the Admin tab, the Messages conversation, the Begin Session and session edit forms and the Delete Session confirmation, a custom item form and the Archive pop-up, Onboarding, Settings with its Manage Devices window and Delete Account confirmation, and the campaign options menu (`wakeJobs.ts`)
- [ ] The character options menu wakes only what it offers: a manager with no code wakes the make job, one with a code wakes the revoke job, and a player who can release also wakes the release job (`CharacterKebabContent.tsx`)
- [ ] Closing and reopening any of these within five minutes sends no further wake-up for the same job, and no screen shows an error if a wake-up fails (`serverWakeUp.ts`)
- [ ] The owned skill card has no typed-cost Upgrade button for a DM, and the normal Upgrade button for a career tier still appears and asks before saving (`SkillRow.tsx`)
- [ ] Pressing Remove on a skill with an Elite-bought tier opens Cannot Remove Skill with numbered steps naming the Elite Skills page; when only a lower tier is Elite-bought it still offers Downgrade, and when the top tier is Elite-bought it offers only Close (`SkillRow.tsx`, `RemoveEntryModal.tsx`)
- [ ] Remove on a Talent an Elite Advance bought, including inside a grouped Talent card, opens Cannot Remove Talent naming the Elite Talents page, and Remove on an Elite-bought weapon training group opens Cannot Remove Weapon Training (`TalentsTab.tsx`, `WeaponTrainingTab.tsx`)
- [ ] The Elite Skills and Elite Talents pages still remove their own Elite-bought cards after a confirmation (`EliteSkillsTab.tsx`, `EliteTalentsTab.tsx`)
- [ ] The box around each character sheet tab has the standard card border and fill, and shows an amber outline while the DM editing override is on (`CharacterSheet.tsx`)
- [ ] The expand chevron on the Companion, Psychic power, Melee and Ranged cards expands and collapses the card, and the Cybernetic weapon card header, each note preview and each Messages inbox row open or expand from anywhere on the card with the hover tint and press effect (`ExpandButton.tsx`, `CardOverlayButton`)
- [ ] The Reveal link on a character row and on a My Character card looks and behaves the same (`RevealCodeButton.tsx`)
- [ ] The plus and minus buttons on the wounds, fate and similar counters match the ones on Gear, Drugs and ammo quantities (`uiStepButtonColour`)
- [ ] The "Select installation side" options in the implant picker look like the other picker rows (`ImplantPicker.tsx`)
- [ ] The Share App, Settings, Messages and Manage campaign buttons, and the header's Dashboard and Back link, are red icon buttons with no outline, the same size as before, and still show a faint red tint when hovered (`IconButton`, `uiIconButtonBorderless`, `uiIconButtonLink`)
- [ ] Every selected pick-one button shows the soft look of its colour in semi-bold text, including the Psychic power, Archeotech and Armour piece form rows, the Melee and Ranged card profile buttons, the Career starting choices, the craftsmanship rows and the Origin selector (`colourToggleSelected`)
- [ ] The Remove, Claim This Character, Archive and Publish buttons use the same outlined design as the other buttons, in red, emerald or amber, with no solid fill (`Button`)
- [ ] Outline buttons such as Add XP, Remove XP, Spend XP and the Career path and branch buttons show their text at the same strength as their border
- [ ] Every tab bar has no box: each tab is its own button, the open one is filled in its colour with white text, and a closed one fills in the same colour with white text when hovered (`SegmentedTabs`, `colourSegmentedTab`)
- [ ] The Insanity and Corruption timelines and steppers use the same degree colours, and damage type letters, toasts and the splash screen show their usual colours
- [ ] The space between the big sections of every tab, such as Gear and Consumables, Worn and Stowed armour, or Minor and Major powers on desktop, is the same on every tab (`uiStackPage`)
- [ ] Page section headings use the shared 36px gap before their content, while opened card bodies use the compact shared stack spacing (`uiAfterHeadingGap`, `uiStackSection`).
- [ ] Cards in a list, such as Gear rows, Companions, Notes, Skills, Talents, Traits, sessions and campaign characters, have the same space between them, and the two columns of a card grid are the same distance apart as the cards inside each column (`uiStackList`, `IndependentCardGrid`)
- [ ] The body of every modal and form, including the information modals, has the same space between its parts (`uiStackBody`)
- [ ] Compact label-and-value stacks and bullet lists in information modals use the same small gap (`uiStackField`); shared editable fields use the 10px label gap (`uiFieldLabelGap`).
- [ ] On a phone, the Skills and Psychic power panels use the same space as the same sections on desktop
- [ ] Every scrollbar, in a long pop-up such as Session in Progress, in a picker list, in the navigation drawer and on the page itself, is thin with a slate grey thumb, a see-through track and no arrow buttons (`src/index.css`)
- [ ] The Wear, Stow, Activate, Deactivate and Equip buttons are extra small on a phone, taller from 640 pixels wide and larger from 768 pixels wide (`EntryActionButton.tsx`)
- [ ] An item whose weight is a dash shows "0 kg", an item whose weight is Varies shows the word "Varies", an item whose weight has a † shows the number only, and the Sky Eye shows "4 kg case" (`weightFormat.ts`)
- [ ] Form fields and pop-up footer buttons using `uiTwoColumnGrid` sit in two equal columns with the same gap at every width. Option buttons in the custom forms, the Experience rank choices and the Ranged picker filters share a tighter gap (`uiOptionGrid`). The side-by-side sections on Skills, Experience, Gear and Weapons sit the same distance apart and start at the top (`uiSectionColumns`).
- [ ] Notes, Traits, Talents and the Archeotech armour lists flow into independent columns that do not line up in rows, and Notes is a single column on a phone (`IndependentCardGrid`)
- [ ] Every row with a name or heading on the left and a button, chip or value on the right, such as the Add buttons beside section headings, the Upgrades and Ammo rows in weapon cards, the Experience entry rows, the device rows in Settings and the chat inbox rows, keeps its two sides at opposite ends with the same gap, and an entry whose left side runs to several lines keeps its buttons at the top (`uiSplitRow`, `uiSplitRowTop`)
- [ ] The app header, a pop-up header, the page toolbar and a toast each keep their title or message dead centre whatever buttons sit on either side, including a toast with a copy button and a long message that wraps; the toast's dismiss button fits on a wide screen (`uiThreePartRow`)
- [ ] On a phone, a power's stat chips (PT, Action, Range, Sustained) sit at their natural widths and wrap like the stat chips on a weapon card, with the same gap on a wide screen (`PowerCard.tsx`, `uiChipRow`)
- [ ] An XP history row has the amount, reason and who and when on the left and the balance at the top right, on a phone and on a wide screen; the Current Rank and Next Rank row keeps its two sides at opposite ends on a phone (`ExperienceTab.tsx`)
- [ ] The rows of a Manage window keep the label on the left and the button on the right with the same gap, and a long label wraps instead of pushing the button out (`ManageActionRow`)
- [ ] The Game Master and Inquisitor plaques sit centred under the top bar gap with no box, in two columns when both exist, on a phone too, and a lone plaque sits on its own and is only as wide as its text on a wide screen, and the names sit as far above the red line of the Players heading as the Game Master label sits under the line below the Party title, on a phone and on a wide screen with the plus button in that row (`PartySection.tsx`, `RolePlaque.tsx`, `uiPlaqueRow`)
- [ ] The tab bars keep equal-width tabs for two, three, four and five tabs (`uiEqualColumns`)
- [ ] Every tab bar, whether it has two, three or four tabs, has the same room above and below its labels, 8px on a phone and 12px from a 640px wide screen up, and the same Small label text, so the Dashboard, Messages, Armour and Corruption bars look level (`uiTabButtonPadding`, `uiTabButtonPaddingCompact`)
- [ ] The Manage Account window in Settings looks and behaves like the Manage windows for a campaign or character, with the same header, divider lines and rows, and an armour upgrade and a weapon upgrade card look alike apart from their chips and information (`ManageModal`, `ManageActionRow`, `UpgradeEntryCard`)
- [ ] Every pop-up except a compact pop-up has the same space between its header line and its first content, 34px on a phone and 38px on a wide screen. Compact pop-ups, including forms, Reveal Code, information, confirmations and short option lists, start their first content 24px under the line on a phone and 28px on a wide screen (`uiPopupHeaderLineGap`, `uiPanelBodyPaddingTop`, `uiCompactPopupTopPadding`).
- [ ] A confirmation pop-up such as Delete Account, a form pop-up such as Edit Display Name and the Reveal Code window each have a line above their buttons, with 24px above and below the buttons on a phone and 28px on a wide screen, while the pickers' own footers keep their smaller padding, and the room under a confirmation's sentence matches the room under a form's last box (`ConfirmModal`, `PickerModal` `footerClassName`, `uiCompactPopupFooterPadding`, `uiCompactPopupBottomInset`)
- [ ] The Manage Account window and the Manage windows for a campaign, a character and a chat leave as much room under their last row as sits between the header line and the first row, 34px on a phone and 38px on a wide screen (`ManageModal`, `uiPopupHeaderLineGap`)
- [ ] The History pop-up opened from Manage Character starts its first line 24px under the header line on a phone and 28px on a wide screen, with 26px (30px) under its last line, and the Position Portrait window has a line above Save and Cancel with 24px (28px) above and below them (`CharacterRow`, `PortraitUpload`, `uiCompactPopupTopPadding`, `uiCompactPopupFooterPadding`)
- [ ] On the Party page a DM sees a small round plus at the corner of every character's portrait and can change that portrait; pressing it opens the picker and does not open the character sheet, and a player sees no plus on other players' characters (`CharacterRow`, `PortraitUpload`)
- [ ] The portrait plus is a 24px circle with a 2px red outline and a glowing plus, on the DM's list and on a player's own character card (`uiPortraitPlusButton`, `uiBorderThick`)
- [ ] Pressing the cog, the message icon or the portrait plus inside a character row presses only that button, and the row itself does not shrink; pressing the row elsewhere still shrinks it (`uiRowLinkFeedback`)
- [ ] Delete Permanently on a custom item, the confirm button of every typed DELETE pop-up, Force Release Ownership, Release Character and the Revoke button in the character options menu all use the same dark red button with red text and no outline that brightens on hover, while Remove buttons keep the red outline (`colourButtonDanger`, `Button`)
- [ ] The sentence in every confirmation pop-up (Rotate Code, Release, Keep Your Chat, Delete Chat, Restore Chat and the permanent Delete) is at the Large text size, 16px on a phone and 18px on a wide screen (`ConfirmModal`)
- [ ] Every medium button, which is the default size, has Large text and is 4px taller than before, and nothing wraps or crowds because of it: the confirm and Cancel buttons of the pop-ups side by side on a phone, the offline strip, the active rank choice on the Experience tab and the Add Custom row in a picker (`uiButtonSizes.md`)
- [ ] The Delete button in the Delete Chat pop-up and the Delete My Chat button in the Keep Your Chat pop-up use the normal red outline button, the same as an ordinary Remove, and not the dark red permanent Delete button (`ManageChatModal`, `KeepOrDeleteChatModal`)
- [ ] The loading spinner and the Position Portrait zoom slider use the same red as the page titles (`colourSpinnerAccent`, `colourInputAccent`)
- [ ] The header menus, the section drawer and every pop-up share one strong shadow, and toasts and the Scroll to top button share one lighter shadow (`colourShadowStrong`, `colourShadowRaised`)
- [ ] The middle Characteristics card of the slider has a bright red glow (`colourGlowCardRed`).
- [ ] A pulsing Weapon Training pill glows in the colour of its group, a pulsing exotic pill glows fuchsia, and the Psy Rating square pulses harder at a higher rating, in the same indigo at every rating (`GlowChip`, `colourGlowPulseRgb`)
- [ ] A button given a pulse, such as Rank Up, glows red and fades about every 2.4 seconds, the same way as a pulsing pill (`Button` `pulse`, `glowPulseStyles.ts`)
- [ ] With the device set to reduce motion, a pulsing button or pill stops fading and keeps a steady bright glow (`uiGlowPulse`)
- [ ] The Add, View, Create, Claim, Equip and Stow heading buttons are 44px squares drawn as four red corner brackets, with a larger plus or eye that has a small red glow, and a faint red tint behind the icon when hovered; the View button matches the Add button, and a disabled one is dimmed like any disabled button (`IconButton` `primary`, `uiPrimaryActionButton`)
- [ ] The corner brackets of the Add and View heading buttons follow the same corner as the cards, and the blurred backing of the floating phone button is the same blur as the other backdrops (`primary-action-corners`, `uiFloatingActionBackdrop`)
- [ ] The small Add and View buttons inside cards, such as Add Ammo, Add Upgrade and Add Exotic Weapon Training, have no outline and keep their size and red colour, like every other icon button (`IconButton` `size="sm"`)
- [ ] A filled row that is a link, such as a campaign on the Dashboard or a character on the Party page, fills slate when hovered or focused, but not while the pointer is over the button inside it; a row holding its own link reacts the same way (`DividedListRow`, `uiRowLinkFeedback`, `uiRowOverlayLinkFeedback`)
- [ ] The gap under a section heading and above its first row or empty message is the same on the Dashboard, Party, Background, Settings devices and the Manage windows. Pages use the shared top-bar spacing, with the tighter inset for a secondary toolbar (`uiAfterHeadingGap`, `uiMainPadding`, `EmptyListMessage`).
- [ ] The Characteristics, Bonus and Movement headings are the light blue label colour and a step larger than the numbers under them (`uiCellLabel`, `uiCellValueSm`)
- [ ] The Ammo and Upgrades sections on a weapon card, and Upgrades on an armour piece, start closed, open and close by their title, and keep their Add button in reach while closed (`CardSection`)
- [ ] The campaign page shows the campaign name in the top bar and a character sheet shows the character's name (Unnamed Character when it has none); a long name wraps onto a second line and stays centred, and there is no large title under the bar (`AppHeaderShell`, `headerTitle`)
- [ ] The title bar of a character sheet and of the campaign page has no box, only a line under it, with the same 14px above and below its heading, and the same holds for a pop-up header such as Manage Account (`TitleToolbar`, `uiTitleBarTopPadding`, `uiTitleBarBottomPadding`)
- [ ] The grey dividing lines are the brighter slate-600, and popover and disabled control borders stay darker (`colourDivider`, `colourBorderMuted`)
- [ ] The Players list is alphabetical with no search box, sits under a red heading with a dark red line, and its rows are filled rows with a small gap between them; the Dashboard campaign lists, archived ones included, look the same, and a campaign row shows the Created date under its name and no Inquisitor name, while an archived campaign row shows its name in the muted colour at the same size, weight and line height (`RuledHeading`, `DividedList`, `uiCampaignRowNameText`)
- [ ] A recovery code shows under a red Recovery Code title with no box round it in the backup banner, the welcome screen, the reveal pop-up and the character options menu (`RecoveryCodeDisplay`)
- [ ] The Add Skill and Add Elite Skill pop-ups show a skill family such as Cipher as one card that opens its skills in a window with a Back button, and list General skills on their own (`skillCategoryGroups.ts`, `SkillCategoryCard`)
- [ ] Elite Skills and Elite Talents bought more than once sit together under one card named after the skill family or the talent
- [ ] On a phone, a sideways swipe starting anywhere from the top of the list down to the bottom of the screen changes tab, and a swipe that starts on a pop-up or menu does nothing (`useSwipeableTabs.ts`)
- [ ] Cybernetics and Armour show one section at a time on a phone with a tab bar, all their sections side by side on a wide screen, and swipe between sections (`SwipeTabPanel`)
- [ ] A hidden tab never shows a floating button, and the Corruption, Insanity and Talents wide columns show none (`SwipeTabPanel`, `FloatingSpot`, `NoFloating`)
- [ ] Opening the installed app or reloading the page shows the same near-black background in the browser bar, the launch screen, the static splash and the app, with the same red title and spinner before and after React loads (`index.html`, `src/index.css`, `pwaOptions.ts`)
- [ ] Every tick box with a sentence, in the Touched by the Fates and removed Disorder confirmations, the GM review line, the recovery code confirmation in Onboarding, the Also remove XP option in the session delete pop-up and the Stacks with worn armour option in the custom Archeotech armour form, has the same 16 pixel box with a red tick, the same text size and grey, and the same gap; the box lines up with the first line of a long sentence and the pointer shows over the whole row (`CheckboxRow`)
- [ ] The recovery code confirmation in Onboarding stays centred and shows its red star after the sentence, and the Also remove XP box cannot be clicked while the delete is saving (`CheckboxRow`)
- [ ] The Concealed Weapon Bionic pop-up has the same header, divider lines and Back and Cancel footer as the other pickers, and its title and buttons stay in place while a long weapon list scrolls (`PickerModal`)
- [ ] Every pop-up title bar has its red title centred above the inset divider and uses the shared borderless red icon for Close on the right, or Back where the pop-up returns to an earlier step; inside a chat the Messages window shows Back on the left and Close on the right, and the startup error and Complete Background pop-ups show no button (`ModalHeader`, `IconButton`).
- [ ] Shared pop-up titles are 18px below 1024px and 22px from 1024px (`uiTextSizeModalTitle`).
- [ ] A pop-up has no outline, a dark fill and a bright red glow round its edge, its text is the normal light grey, and filled rows inside it are the lighter navy (`ModalShell`, `colourShadowModal`, `colourFillModalRow`)
- [ ] The label above a text box in a form is in the label blue with about 10px between it and the box, in the Display Name, campaign and character pop-ups and above the typed DELETE box, and a pop-up form has a little extra room under its last box (`uiFieldLabelGap`, `uiCompactPopupBottomInset`)
- [ ] The question in a Delete confirmation is in the larger text size (`DeleteConfirmModal`)
- [ ] The QR code in the Share App pop-up has space below it, and a recovery code under its red title lines up with the title's text and not with its red bar (`QrModal`, `uiSectionHeaderContentInset`)
- [ ] A page with a title bar under the top bar starts closer to the top bar than a page without one (`uiMainPadding`, `data-title-toolbar`)
- [ ] The Claim History on the Admin tab and the XP History on the Experience tab show their times on a 24-hour clock (`formatDateTime`)
- [ ] The corner brackets of the Add and View heading buttons are 2.2px thick at 70% opacity and brighten on hover (`primary-action-corners`).
- [ ] Position Portrait shows Save and Cancel in two equal columns, like the other pop-ups (`uiTwoColumnGrid`)
- [ ] The chat message box keeps its taller size, with the Send button the same height beside it (`editableInputLargeClass`)
- [ ] A Tech-Priest's Cybernetics tab shows each of the six Mechanicus Implants once, under Implants, with no separate Mechanicus Implants section (`CyberneticsTab`)
- [ ] Pressing any button, card, picker row or Dashboard campaign card shrinks it by the same small amount, and nothing shrinks when the device asks for reduced motion (`scale-press`)
- [ ] Every control reached with Tab shows the same red ring, including the tick boxes, the portrait zoom slider, the plus and minus buttons and the numbers on counters and quantities, which draw it inside their edge (`uiFocusRing`, `uiFocusRingInset`)
- [ ] On a counter or a quantity, Tab reaches the number, Enter or Space opens the editor, Enter saves and Escape cancels and focus returns to the number, and clicking elsewhere closes the editor without moving focus (`useReturnFocusAfterEdit`)
- [ ] Picker fields and the Age field on the Background tab fill with slate-800 under the pointer and shrink slightly when pressed, and a locked or read-only one does neither (`uiFieldButtonFeedback`)
- [ ] The expand chevron on a card shows a slate square under the pointer, Load older messages dims under the pointer, and neither dims nor shrinks while it is loading; filter buttons, the info button, plus and minus buttons, Reveal, chip dismiss buttons and the Characteristics advance squares fade their colour in instead of snapping (`transition`)
- [ ] Every information button is a red icon with no box, its line looks as thick as the trash icon's, hovering shows the same faint red square, pressing shrinks it, and the rows around it sit where they did (`uiInfoButton`)
- [ ] An information pop-up is one shade, its text sits slightly inside each end of the header line, and on a long entry only the text scrolls while the title and close button stay put (`InfoModal.tsx`)
- [ ] An information toast message shows the same circled i as the information buttons (`InfoIcon.tsx`)
- [ ] Every icon-only button shows an 18 pixel icon, or a 16 pixel icon in a small one; a toast shows its status icon, Copy or Check and its dismiss cross at 18 pixels; and the Scroll to top arrow is the same size as the other icon buttons (`uiIconSize`, `uiIconButtonIconSize`)
- [ ] Plus and minus on Add buttons, steppers and quantity controls, the accordion chevron and the picker arrows are drawn with the same thin rounded line as the other icons, and the chevron and arrows are still 16 pixels (`PlusIcon`, `MinusIcon`, `ExpandChevron`, `PickerArrows`)
- [ ] The pop-up close cross is 18 pixels, and 20 pixels on a large screen. The red cross on a removable chip is 18 pixels and sits centred in the chip. Check an attendee chip in a campaign session, a chip on the Background tab and a chip on a weapon card (`closeCross`, `RemovableChip`).
- [ ] The Armour Location Summary and the Explosive Mishaps table leave the same gap after their first column, scroll sideways on a narrow screen instead of squeezing, and a screen reader announces their column names and table names (`uiTableFirstCell`, `uiTableScroll`)
- [ ] Opening the section navigation on a character sheet or campaign page dims and blurs everything beside it, the top bar and the Scroll to top button included, and a tap on the dimmed top bar only closes the drawer; opening a pop-up dims and blurs the whole page with the same blur (`DrawerBackdrop.tsx`)
- [ ] The side menu, every pop-up and every loading cover darken what is behind them by the same black amount with the same slight blur (`colourDimming`)
- [ ] On a slow connection a loading cover fades in after a short moment with its dots in the middle, and a wait only just longer than that moment does not flash the screen dark (`PendingOverlay.tsx`)
- [ ] While a page, tab or campaign section loads, scrolling and tapping below the top bar do nothing and the keyboard cannot reach anything there, while the top bar still works; on a phone check that dragging a finger does not move the page (`useBlockBehind.ts`, `useBodyScrollLock.ts`)
- [ ] While Settings, the inbox or the player list is first fetched, the darkness covers the whole screen right into its corners, and nothing behind it can be tapped, scrolled or reached with the keyboard (`AppPanelLoading.tsx`, `PlayerPicker.tsx`)
- [ ] While a delete is counted on an archived campaign or archived custom item, only that row darkens, with its dots inside the row and at full strength although the campaign row is pale; the custom item's question opens only after the count (`Dashboard.tsx`, `CustomItemAdminRow.tsx`)
- [ ] While a chat loads, the area below its title darkens with square upper corners and the window rounds the lower ones (`ChatConversation.tsx`)
- [ ] On every screen that swipes, Characteristics included, a swipe on a pop-up, the side menu, the header options menu, the top bar or a notice leaves the page behind unchanged, while the Talent and Elite pop-ups still swipe between their own tabs (`isTouchOnSwipeSurface`)
- [ ] Scroll to top on a long character sheet sits 8 pixels from the right edge of a phone screen (`floatingStyles.ts`)

## 36. Waiting and Instant Saves

A purchase, removal, or downgrade waits on screen and keeps its pop-up open when the server refuses it. Adding, equipping, and changing a quantity or counter change the sheet at once.

### How to test this system

Use an editable character with a career, and slow the network in the browser's developer tools to make the wait easy to see.

- [ ] Upgrading a Skill, adding a Skill from the picker, and adding or upgrading with a manual cost as the DM show waiting dots on the button or the tapped row until the save finishes, and the dialog closes only then (`SkillRow.tsx`, `AddSkillModal.tsx`)
- [ ] Confirming a Characteristic Upgrade shows waiting dots on the Upgrade button and closes the dialog when the save finishes (`CharacteristicField.tsx`)
- [ ] Training a weapon group, training with a manual cost, buying a career exotic weapon and adding an exotic weapon as the DM show waiting dots on the confirm button and close the dialog when the save finishes (`WeaponTrainingTab.tsx`)
- [ ] Removing a Background quirk, a Skill, weapon training or an exotic weapon, and downgrading a Skill from the Manage Skill pop-up or downgrading a Characteristic, show waiting dots on the confirming button, and the pop-up closes only when the save finishes (`BackgroundTab`, `SkillRow.tsx`, `CharacteristicField.tsx`, `WeaponTrainingTab.tsx`)
- [ ] Adding a Talent from the picker, including one with a choice or a manual cost, shows waiting dots on the tapped row or the Buy button and returns to the list only when the save finishes; removing a Talent shows waiting dots on the Remove button of its pop-up (`TalentPickerModal.tsx`, `TalentEntryCards.tsx`)
- [ ] Adding, removing or finishing the acquisition of a Trait, and saving a custom Trait, show waiting dots and change talents, cybernetics and gear together in one save, so a refused change leaves all three as they were (`TraitsTab.tsx`)
- [ ] Buying an Elite Package shows waiting dots and closes the dialog only when the save finishes, and removing an Elite Package shows waiting dots on its Remove button (`ElitePackagesTab.tsx`)
- [ ] Choosing a Homeworld or a Career, an Advance Scheme row, an Insanity roll for an Advance Scheme, or finishing a Homeworld, Career or Imperial Psyker choice modal shows waiting dots on the tapped row or button and closes the picker only when the save finishes; a Career change saves the header, talents, experience, insanity and cybernetics together (`BackgroundSetupFields.tsx`)
- [ ] Creating or editing a custom ranged, melee, grenade or shield definition, and creating a custom integrated ranged or melee weapon, keeps the form in its saving state until the character has the item, and only then closes it and shows the success message
- [ ] A purchase the server refuses, such as one that would spend more than the character's Total XP, leaves the dialog open with the error message and without waiting dots
- [ ] A removal or downgrade the server refuses leaves its pop-up open with the error message, the item still on the sheet, and no waiting dots
- [ ] Adding a Gear item, equipping a weapon, and changing a quantity or counter change the sheet at once, and a save the server refuses puts the sheet back and shows the error message
- [ ] Revoking a character's Recovery Code from the options menu asks "Revoke Recovery Code?" first, changes nothing on Cancel, shows waiting dots on Revoke, closes only after the save, and a refused revoke leaves the pop-up open with an error message (`useRevokeRecoveryCodeFlow.tsx`)
- [ ] A refused Delete Session, Release, Force Release or Archive of a custom item leaves its pop-up open with the error message, and a refused Update All Copies or permanent Delete of a custom item leaves its question open instead of collapsing back to the button (`SessionCard.tsx`, `useReleaseFlow.tsx`, `ArchiveCustomItemButton.tsx`, `ConfirmInline.tsx`)
- [ ] Archive on a custom item, on any character sheet tab or in the Custom Item Library, opens Archive Custom Item naming the item and saying it is removed from every character in the campaign, changes nothing on Cancel, shows waiting dots on Archive, and closes only after the save (`ArchiveCustomItemButton.tsx`)
- [ ] Escalating a Disorder leaves its severity unchanged on the card until the save has finished, and a refused save leaves the old severity in place with its pop-up open (`InsanityPanel.tsx`)
- [ ] The Notes line on every Skill, Talent, Trait, Elite Advance, Mutation, Malignancy, Disorder, Trauma, Gear item, Consumable, Drug, Implant, Armour piece, Force field and Archeotech row shows a dash on a read-only sheet with no notes, and an information icon on an editable sheet (`entryNotesLine.tsx`)
- [ ] The pencil on the Personal Notes heading opens Edit Personal Notes, Save stays off until the text changes, shows waiting dots and closes the pop-up only after the save, a refused save leaves the pop-up open with the error message, and Cancel changes nothing (`PersonalNotesForm.tsx`)
- [ ] A personal note stays on the entry after Edit Definition on a custom Gear item, Consumable, Drug, Implant, Armour piece or Archeotech item, and is not shown to another character that owns a copy (`CharacterSheet.tsx`)
- [ ] A Ranged, Melee, Grenade, Shield, Archeotech weapon or shield, Psychic power or Companion on an editable sheet shows a Notes line with the same Personal Notes pencil as the other entries, a Cybernetic weapon shows Craftsmanship, Qualities, Rules and Gained from in that order with no Notes line, and the cards in the pickers show no Notes line (`EntryLines.tsx`)
- [ ] A grenade card shows a Quantity row with a small counter behind a divider line, the same as a thrown Ranged or Melee weapon, and the "3 ready, rest stowed" note still shows when more than three are equipped (`EntryQuantityRow.tsx`)
- [ ] The Rules line on an ammunition or upgrade card, the Linked chips on an integrated implant, Spare Cells on a force field and the Clips and Rounds counters on ammunition look and behave as before (`EntryDetailLine.tsx`)
- [ ] The information windows of the drug picker, the Elite Advances, Mutations, Malignancies, Disorders, armour and weapon qualities, companion profiles, careers, homeworlds and implants use the same sky-blue heading over their text, and the Side Effects heading in a drug window is no longer a different colour (`InfoSection.tsx`)
- [ ] Every Experience rank card, the current one included, starts collapsed, and the rank titles use the same size as other card names (`ExperienceTab.tsx`)
- [ ] The Archived campaigns button, the Claim History button and the development stack trace button share one look: a chevron that turns when open, and they show and hide their content (`DisclosureButton.tsx`)
- [ ] The Notes cards have the same header padding as the expandable cards, the Messages inbox rows are filled rows with the shared row padding, and the stowed grenade name has the same weight as other item names (`uiCardHeaderPadding`)

## Coverage notes

This checklist covers the 21 character-sheet sections, the cross-cutting systems, and the app-shell pages outside the character sheet. Sections 21-33 cover systems and pages such as Dashboard, Onboarding, Settings, Campaign Overview and Messages. Section 34 covers the added Elite Advance and Alternate Rank flow.

**Character-sheet source review (§1-20 and §34):** The reviewed scope includes every
tab component, picker, custom-item form, and the shared hooks and helpers
behind them:
`useCharacterSheet` and its four constituent hooks (`useCharacterPermissions`,
`useCharacterMutations`, `useCharacterData`, `useCharacterHelpers`),
`useSkillComputation`, `useSwipeableTabs`,
`useQuantityEdit`, `useAssignedItemMeta`, all of
`pages/CharacterSheet/WeaponsTab/index.tsx` end to end (including the handler
bodies, slot-counting
logic, and the grenade "stowed beyond 3" split card), `ArmourPicker.tsx` and
`ArmourUpgradePicker.tsx`, `ArcheotechPickerModal.tsx`, and every custom
form (ranged/melee/grenade/shield/armour/gear/consumable). The Insanity and
Corruption review also includes their data-layer implementation:
`characteristicModifiers.ts`, `characteristicModifierTotals.ts`,
`rollModifierValues.ts`, `RollEditor.tsx`/`RollModifierFields.tsx` (the
manual 1d10 modifier flow used by certain Malignancies and Mutations), both
reference pickers, both row components, and the
`corruptionUi.ts`/`insanityUi.ts` timeline/colour logic. `RollChip` is a
static roll-range label rather than an interactive roller; no
manual roll-button test is therefore required.

**App-shell and account-system source review (§23-33):** The reviewed scope
includes `App.tsx` (route shell, auth gate and onboarding/profile-integrity gates),
`useAuth`, `useDeviceLink`,
`useLinkDevice`, `identityService.ts`, `deviceLinkService.ts`,
`userAccountService.ts`, `profileService.ts`, `Settings.tsx`,
`Onboarding.tsx`, `Dashboard.tsx` and all its inline
sub-components, `CampaignOverview.tsx` plus every file under
`pages/CampaignOverview/` (`SessionForm`, `SessionCard`, `CharacterRow`,
`CustomItemLibraryAdmin`, `CustomItemAdminRow`), the `ClaimCharacter/` flow
(`ClaimPreview`, `useRecoveryLookup`),
`characterService.ts`, `campaignService.ts`, `sessionService.ts`,
`recoveryLookupService.ts`, the propagation and removal logic in
`customItemService.ts`, `useCustomItemLibraryActions`,
`ChatInboxModal.tsx`, `ChatConversation.tsx`, `ChatMessageList.tsx`, `MessageInput.tsx`,
`chatService.ts`, `ChatsContext.tsx`, `useChatMessages`, `useReleaseFlow`,
`useDeletionChatChoice`, `useClaimLogs`,
`AppHeader.tsx`, `SectionDrawer.tsx`, `RecoveryBackupBanner.tsx`,
`useInstallMode`, `CampaignsContext.tsx`, `useCampaign`, `useArchivedCampaigns`,
`useCampaignCharacters`, `useUserProfile`,
`firestore.rules` in full (the source for the permission-boundary checks in
§29), `firebase.ts`
(including explicit multi-tab persistent offline-cache configuration),
`main.tsx`/`pwaUpdateState.ts` (the service-worker install and update flow
behind §23), `PortraitUpload.tsx`/`portraitService.ts` (crop to 256 px and
base64 storage on the character document), the Toast system
(`ToastProvider`/`ToastItem`/`ToastContainer`/`ToastContext`), and the
shared form primitives containing application logic:
`CharacteristicField.tsx`, `FormField.tsx`, plus `validation.ts`,
`recoveryCode.ts`, `claimLog.ts`,
`characterFactory.ts`, `pages/CharacterSheet/weapons/weaponHelpers.ts`,
`stats.ts`, `skillUtils.ts`,
`exportCharacter.ts`, `armourLocations.ts`, `createLocalId.ts`,
`formInput.ts`, and `gameRules.ts`.

**Excluded from this behavioural source review:** The `data/reference/*`
sourcebook files were audited for content correctness during the separate IH
sourcebook review. They contain static data and were not re-reviewed as
behavioural logic for this checklist. The `ui/*` primitives (`Button`,
`Chip`, `PickerModal`, `ModalShell`, `Stepper`,
`StatChip`, `ItemMetaChips`, and the `*Styles.ts`/`colourTokens.ts` files)
are presentation-only wrappers with no independent business logic. Their
behaviour is exercised indirectly through the relevant checklist sections
rather than through separate file-level tests. Type-definition files
(`types/*.ts`) were reviewed alongside the logic that consumes them rather
than as an independent category.

**Separate test scopes:** Accessibility testing, true concurrent-edit race
testing, cross-browser and cross-device compatibility, and tests requiring
direct Firestore/API calls are maintained as separate QA activities rather
than being included in this click-through checklist. Permission boundaries
reachable through the normal UI are covered in §29. Permission paths that
require direct requests are covered by the automated Firestore rules suite
(`npm run test:rules`).
