# kit

`~/Code/kit` — the community kit, `SDBlackBox/StarDrive-community-kit`, branch `main`.
Until 2026-11-23 it was nested at `/mnt/fire/StarDrive/docs/kit`.

## 2026-11-26 (language menu)

- The nav translator now offers StarDrive's own languages, not German alone. Source of truth in the
  checkout: `Ship_Game/GlobalStats.cs` `enum Language` (English, Russian, Spanish, Ukrainian, German,
  Portuguese, Polish) and `LangToken` in `Ship_Game/Data/Localizer.cs` (`ENG RUS SPA UKR GER PTB POL`).
  `GameText.yaml` fills ENG 4011, PTB 3587, RUS 3596, UKR 3321, SPA 1973, GER 2 — no POL yet.
  `game/Content/{Advice,DiplomacyDialogs,Tutorials}/French` exists but there is no `Language.French` and
  no `FRA` column, so French is left out of the menu as unsupported.
- `build-moddable.py`: `LANGUAGES = ["de","ru","es","uk","pl","pt"]` feeds `includedLanguages`.
  Verified in headless Chrome on `moddable/localization.html`: the `goog-te-combo` lists German, Polish,
  Portuguese (Brazil), Russian, Spanish, Ukrainian. All 9 pages carry it; audit still 472/28.
- `moddable-sections.py` localization section now has a second prompt block: translate the guide into any
  language a name, concept-first — register rules, one rendering per term, keep `<code>`, tag names,
  markup and `{tokens}` verbatim, gloss a tag that stays English rather than inventing a word, and note
  that a language outside the seven columns is for reading the guide, not for the game (no eighth field).
  The old prompt's `Keep \n,` line was rendering a real newline; escaped to `\\n`.

- Committed and pushed 2026-11-26 as `a4fe199` (`95ebbb6..a4fe199`, 16 files, tree clean): the
  localization section, this language menu and prompt, the per-family file/layout blocks, the goods
  rewrite to one YAML list, and the new `translation-notes.md`, which holds the language-set source, the
  `protect()` rule, the measured machine-translation failures and the headless-Chrome check.
- shadowbrain cannot take a write from a session: it has no `put` command, and `export`/`import` both die
  in `Module._pg_initdb` (pglite) even with the lock free — no session lock, a broken DB open. Writes only
  through the MCP `memory_put` tools, which this Freebuff session does not expose.

## 2026-11-26 (translation)

- Decision: no hand-written German edition. The guide stays English and the reader flips a page
  translator. The `--lang de` / `i18n/de.py` plan (side-car German prose, `DE:` gloss per tag) is
  parked, not built; nothing German was written.
- Tested Google's translator in Chrome on 2026-11-26 with `#googtrans(en|de)`: `<code>` text survives
  untouched — 179 of 179 code spans on `moddable/localization.html` came back byte-identical, including
  `ShipModule.NameIndex`, `<NameTranslationIndex>`, `Localizer.Token`, `ushort`. Standalone `HullName`
  becomes `Rumpfname`, in a sentence it does not.
- The translator strips the whitespace that follows an inline element, which glued `ushort` onto the next
  word. `&nbsp;` after `</code>` survives the round trip; a CSS margin does not. Closed `<details>` are
  translated, and the widget also works from `file://`, not only over http.
- Quality is uneven on terse technical English, so no claim of a reviewed German: `Design the bay
  launches` → `Entwerfen Sie die Starts der Bucht`; isolated `In vanilla:` → `In Vanille:`, in context
  `In der Vanilla-Version:`.
- `build-moddable.py` now has `protect()` — `translate="no" class="notranslate"` on every `<code>`,
  `.nm` and `.ty`, and the space after inline code swapped for `&nbsp;` — and a `TRANSLATE` constant that
  puts the widget in the nav of the hub and all 8 section pages. Audit unchanged at 472 violations /
  28 findings; all 9 pages rebuilt, and inverting the transform reproduces the unprotected build exactly.
- `test-prompt.py` fails 6 checks for reasons older than this: it hardcodes seven section pages (there
  are 8 since the localization page) and quotes landing-page counts that `build-site.py` has not
  re-rendered.

## 2026-11-26 (later)

- Localization page now explains dialog text as files, not ids: `DiplomacyDialogs/<Language>/*.xml` and
  `Encounter Dialogs/*.xml` hold raw lines; English loads first, the selected language over it, and
  `AddMissingDialogLines` copies any `DialogType` the file lacks from the English one (with a warning).
- Placeholders are whole, space-delimited, case-sensitive words: `SING`, `PLURAL`, `TARSYS`, `TAREMP`,
  `TECH_DEMAND` in diplomacy, each also with one of `. , ? !`; encounters add `ADJ1`, `ADJ2`, `MONEY` and
  strip one punctuation mark themselves. `SING...` and other double-mark forms occur in vanilla and print
  literally. No braces, `$` or brackets. Values come from `Traits.Singular/Plural/Adj1/Adj2`, the target
  system `Name`, the target empire `Traits.Name`, the offered tech's `NameIndex`.
- Mod text id band: **60,000-65,535**. No range is assigned to mods by the file header; 1-99,999 is general
  (vanilla uses 3,705 entries, highest 18,285), 100,000-199,999 codex (277 entries, highest 100,297),
  200,000-299,999 reserved in `docs/codex-plan.md`. The 65,535 ceiling is because `ShipModule.NameIndex` /
  `DescriptionIndex` are `ushort`. The 29 entries with no `Id` are generated after the max, landing at
  100,298-100,326. A clashing `Id` does not fail: the mod load wins the `Strings[Id-1]` write and silently
  replaces the vanilla string.
- The field table was corrected: modules and techs DO carry `NameIndex`/`DescriptionIndex`
  (199 and 190 files), plus Buildings 115, ShipRoles 24, PlanetEdicts 1, Artifacts 1, `Goods/Goods.yaml`,
  Races troop fields, `PlanetTypes.Composition`, `Codex.yaml` `TitleId/ShortDescId/TextId` and UI
  `Title`/`Tooltip`. Eleven families read a GameText id; a 45-row table on the page says what each family
  does instead (raw string, per-language file, or nothing).
- Page is now 13 `<h2>`, 9 tables, 5 code blocks, 0 `values only`; audit unchanged at 472 violations /
  28 findings.
- `test-prompt.py` was last green before that page existed: it asserts seven section pages.


- Localization has its own page: `moddable/localization.html`, section "Localization and text ids",
  owning `GameText.yaml`. `ui-assets` no longer holds the family and links to the page instead. The
  page carries the merge order, the id space, the fields that point at ids, the language fallback,
  the token syntax, a mistakes table and a copyable LLM prompt for multi-language entries.
- Read from `Localizer.LoadFromYaml`: vanilla `Content/GameText.yaml` first, then
  `Mods/<Mod>/GameText.yaml` if present; merge by NameId (a match replaces the text and keeps
  vanilla's number); entries with `Id <= 0` get generated numbers after the highest id, in file
  order; text sits at `Strings[id-1]`, one column per language with ENG fallback. Switching language
  re-reads both files, clears the parse cache and rebuilds codex hooks.
- Vanilla GameText: 4,011 entries, 3,982 with an explicit `Id`, highest 100,297; 29 have no `Id`
  (`Saving`, `UpkeepCost`, `TotalModuleSlots`…) and their numbers move when entries are added.
  Non-empty columns: ENG 4,011, RUS 3,595, UKR 3,320, PTB 3,586, SPA 1,973, GER 2, POL none.
- Three ways text is reached: an int field goes through `Localizer.Token(id)` and prints
  `<localization missing>` when absent; a `LocalizedText` field takes an int, a string with `{`
  (parsed) or a raw string; `Localizer.Token(string)` accepts a NameId or a numeric string and
  returns the input on a miss. Id fields found: Building `NameTranslationIndex`, `DescriptionIndex`,
  `ShortDescriptionIndex`; Good `NameIndex`/`RefinedNameIndex`/`DescriptionIndex`; Artifact
  `NameIndex`/`DescriptionIndex`; EmpireData `TroopNameIndex`/`TroopDescriptionIndex`; ShipRole
  `Localization`; `PlanetType.Composition` and UI `Title`/`Tooltip` are LocalizedText. Other names
  (module, tech and building UIDs, design names) are raw identifiers and are not translated.
- `gametext` rewritten as 9 cards in `Entry` (NameId, Id) and `Translations` (ENG, RUS, SPA, UKR,
  GER, PTB, POL). Audit 473 -> 472 violations, 29 -> 28 findings; the section page count is 8 and
  the hub says so.
- Every family heading is now the file, not the topic: `ShipModules/*.xml`, `Hulls/*.hull`,
  `Globals.yaml`, `Audio/`. The name and role sentence moved to the line under it, the TOC and nav
  keep the friendly title. `file_spec()` in `build-moddable.py` lists the exact files when a family
  has six or fewer, and the folder pattern otherwise.
- Effect buckets under those headings: module groups are now damage, defence, movement, support,
  power, fit and hull gating; weapons are damage / rate of fire / projectile / beam / damage types /
  bombing / look; hull's `Engines and the slot grid` split into `Movement — thrusters` and
  `Fit — the slot grid`; `shiproles` `Role rules` became `Experience and relations`; `globals`
  `Feature flags` became `Mechanics on or off`. Counts: 45 families, 5,728 files, 1,069 tags; audit
  unchanged at 473 violations / 29 findings, `--audit` still exits 1.
- Loader audit: the 45 are 45 content types, not 45 loaders. Only `ResourceManager.LoadDialogs`
  (Encounters + DiplomacyDialogs) and `ResourceManager.LoadBlackboxSpecific` (Budgets + Codex)
  serve two families, and `planetedicts` / `militaryresearch` have no loader at all. Containers that
  genuinely hold several file types: `audio` (AudioConfig.yaml + sounds), `particles` (YAML +
  compiled shaders), `ui` (layout + scene), `miscassets` (five asset folders), and the
  textures/models/fonts asset loaders.
- Rewrote `diplomacy` from the code. The file is two lists under one root:
  `<DiplomaticTraitsList>` with six `DTrait` and `<EconomicTraitsList>` with five `ETrait`. The old
  family folded ETrait's five fields into DTrait and typed five `int` fields as float; all 18 cards
  now carry traced prose and no `values only` pill.
- Dead or unbound keys in that file: `WeaknessDecline`, `PowerIncrease`, `TrustGainedAtPeace` and
  `ColonyGoalsPlus` are declared and parsed but read nowhere in the checkout; `NaturalRelChange`
  (Honorable writes 0) has no field on DTrait at all and is dropped silently. `ShipGoalsPlus` is read
  once, at EmpireAI construction (Militarists 6).
- The real gates: NAP is offered while `AvailableTrust > NAPact`, trade needs a NAP and `> Trade`,
  alliance rejects below `Alliance + TotalAnger`, open borders charge `NAPact + 7.5`. Territorialism
  is the war test (`TotalAnger > T`) and a peace writes off `T/3`; anger dissipation comes off all
  four pools per turn and doubles in peace.
- `EconomicResearchStrategy` is `Balanced` in all five vanilla entries, so every `EconomicPersonality()`
  is Generalists; the strategy an empire actually researches with is looked up by `Name` in
  `EconomicResearchStrategies.yaml` (Expansionists, Generalists, Industrialists, Militarists,
  Technologists).
- Deleted the two stale NOTES entries that were overriding the new cards (`Alliance`,
  `NaturalRelChange`). Audit 492 -> 473 violations, 33 -> 29 findings.
- Every family now names the file its loader actually deserializes (`Read from …`) and, under
  **How these files are laid out**, the shape of one entry and the guide's sections. Shapes are read
  from the checkout with `_yaml_layout` (list of `- Type:` blocks / map of blocks / flat settings
  plus tables) and `_xml_layout` (ElementTree; the entry is the element with the most distinct child
  names), so `ArrayOfArtifact` and `<RacialTraits>` are described as lists, not as one object.
- Families covering more than one shape state it themselves in a `shape=` field: `codex` (entries
  start with a lone `-`; the inline `- UID: value` form drops a value in this parser), `audio`
  (`- Category:` holding `- SoundEffect:` items), `mgcb` (build manifest, never read at runtime),
  `ui` (layout tree plus flat scene) and `particles` (parsed YAML beside compiled shaders).
- Audit unchanged at 492 violations / 33 findings; `--audit` still exits 1.
- Rewrote the `goods` family from the loader, not the content: `ResourceManager.LoadGoods` reads only
  `Goods/Goods.yaml` (`DeserializeArray<Good>`), so the per-good XML files beside it (`Name`, `Mass`,
  `Cost`, `IsCargo`, `IconTexturePath`) are legacy and unread. The family now documents the 11 real
  `Good` fields plus the list element; the page counts 1 file, not 9.
- Audit 528 -> 522 violations: all 6 `values-only` goods cards gone, no new ones. The 2 stale
  dead-key notes for goods `Mass`/`IsCargo` are deleted from `moddable-notes.py`.
- The enum table comes from `ExoticBonusType` via `values=("enum:...", EXOTIC_BONUS_TYPES)`; the
  glosses matter because the empire keys one bonus entry per type in a `Map` (a `Dictionary`, so a
  duplicate type throws at empire creation).
- Not committed; kit is dirty with 5 files (data, notes, audit log, `colonies.html`,
  `moddable-content.html`). `--audit` still exits 1 on the 522 outstanding violations.
- Finished the four families that were next: `dyson`, `tech/research`, `tech/militaryresearch`,
  `ships/shiproles`. Audit 522 -> 492 (exactly the 30 cards), findings 39 -> 33 (the six dead
  `militaryresearch` no-reader rows vanish with the cards).
- `militaryresearch` is confirmed dead content: the only references to `BeamPath`/`HullPath`/etc.
  outside `Swarm.xml` are a build-manifest line. Every card is now the fixed dead-key sentence and
  the family says the folder is loaded by nothing.
- `research`: `LoadYaml` sorts by `IsAll`, which puts the All block **last**, and
  `LoadResearchOptions` assigns `toMap[key] = value` as it goes, so All overrides a race block for
  any key both set. The comment above the sort claims the opposite.
- `shiproles`: `KillExpPerLevel` and `Race.Upkeep` are parsed but read by nothing; the top-level
  `<Upkeep>` every vanilla file writes has no field on `ShipRole` at all. `LoadShipRoles` keys by
  `Enum.TryParse(Name, out RoleName)`, so the spelling is the identity and a miss is silent.
- `dyson` is presentation-only: 8 layers per stage, 4 back / 4 front, alpha rises per 25% of
  completion, and production lives in the swarm code rather than this file. Family roots are set
  so the audit cites `SunLayerInfo`/`DysonRings`, not unrelated classes.
- Remaining biggest families: `ui` 51, `racialtraits` 46, `technology` 35, `particles` 35,
  `events` 31.

## 2026-11-23

- Moved into the hub so it launches on its own instead of being reached through the game
  checkout. StarDrive never tracked it (zero tracked files, `.git/info/exclude` listed
  `docs/kit/`), so that side saw no change: dirty count stayed 16.
- Copied with `cp -a`, verified identical HEAD `b0a6272`, identical dirty list and file
  count (269 files, 64 tracked), then removed the original. The 11 uncommitted files
  travelled, including the two scripts below.
- It no longer infers the game checkout from its own location. `build-moddable.py` and
  `test-prompt.py` use `star_drive_root()`: `$STARDRIVE_ROOT` first, then the checkout it
  sits inside, and only a candidate containing `game/Content` is accepted — otherwise it
  exits with a message. Without that, `HERE.parent.parent` from `~/Code/kit` is `~/Code`,
  a directory, so it would have resolved to the wrong tree silently.
- Work from the kit with `export STARDRIVE_ROOT=/mnt/fire/StarDrive`.
- StarDrive's local `.claude/skills/playtest-review` dump script was globbing
  `docs/kit/moddable` relative to cwd; it now reads `$STARDRIVE_KIT`, default `~/Code/kit`.
- `build-site.py` needed nothing — it already used `HERE` and GitHub URLs.
- Left alone on purpose: 141 occurrences of `docs/kit/` across 35 kit markdown files, plus
  3 `../AGENTS.md` and 1 `../README.md` link. The docs are team-shared and most readers
  still have the kit nested inside the game checkout.
- No chats are recorded for it: those sessions were launched from StarDrive, so their
  transcripts sit under `projects/StarDrive`. `history.py kit` reports 0 chats.
