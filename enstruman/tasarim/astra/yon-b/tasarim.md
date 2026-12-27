# Müzik Hocam — Dünya Atlası
**Visual system 1.0 · Direction B · Mobile · Türkçe / English**

## 01. Brand idea

1. **The world is a collection of sounds.** The interface feels like opening a beautifully illustrated atlas, not starting a training program.
2. **Malachite green** is the colour of the teacher: knowledgeable, reassuring, unmistakable from the first screen.
3. **Citron** is the colour of a sound coming alive. Apricot, rosewood, bamboo and steel distinguish the instruments.
4. **The listening lyre** combines the strings of an instrument, the shape of an ear and a person at the centre of two embracing curves.
5. **The teacher is close, the world is wide.** Practice is personal and uncluttered; Explore is expansive, colourful and editorial.

The visual signature is the relationship between the precisely drawn instrument, concentric resonance lines, bold typography and large, uninterrupted fields of colour. No faux paper, vintage ornaments, glowing AI effects, national flags or generic music-note wallpaper.

---

## 02. Colour system

The primary is **Malakit / Malachite `#00574B`**, a mineral green with enough blue to feel cool and precise, and enough green to feel alive. It is dark enough for white text without needing an almost-black interface.

The background is a very pale, cool mineral white. The warmth comes from the illustration palette rather than from beige UI chrome.

### Semantic tokens

Contrast values below are calculated in sRGB, rounded to one decimal. Unless otherwise indicated, the figures are foreground against the applicable surface, in **light / dark** order.

| Token | Light | Dark | Use | Contrast |
|---|---|---|---|---|
| `--kagit` | `#F4F8F7` | `#0C1F1C` | App canvas | — |
| `--beyaz` | `#FFFFFF` | `#17312C` | Cards, sheets, navigation | — |
| `--murekkep` | `#102D29` | `#EDF8F3` | Main text on canvas | 13.7 / 15.7 |
| `--ikincil` | `#48635E` | `#B3CDC5` | Secondary text on canvas | 6.1 / 10.1 |
| `--cizgi` | `#D7E4E0` | `#34514A` | Decorative dividers only | Not a control boundary |
| `--soluk` | `#586E69` | `#A1B9B3` | Disabled text on subtle fill | 4.7 / 5.6 |
| `--kontrol-cizgi` | `#69817C` | `#85A59D` | Required input boundaries, empty selection indicators | 4.2 / 5.2 on card |
| `--keten` | `#E9F1EF` | `#213D37` | Inactive tracks, subtle groups | — |
| `--vurgu` | `#00574B` | `#7BE8C5` | Primary action background | — |
| `--vurgu-yazi` | `#00574B` | `#7BE8C5` | Links, active text on canvas | 8.0 / 11.6 |
| `--vurgu-ustu` | `#FFFFFF` | `#102D29` | Text on primary action | 8.5 / 9.9 |
| `--vurgu-zemin` | `#D5F5E9` | `#18493D` | Selected containers | 7.3 / 6.9 with accent text |
| `--basari` | `#16633F` | `#83E6AF` | Correct note, completed step | 6.3 / 7.4 on own tint |
| `--basari-zemin` | `#DEF5E6` | `#164331` | Success field | — |
| `--uyari` | `#814300` | `#FFD092` | Attention, detuning | 6.8 / 7.6 on own tint |
| `--uyari-zemin` | `#FFF0CF` | `#50381D` | Attention field | — |
| `--tehlike` | `#A92845` | `#FFB6C5` | Error, destructive text | 5.8 / 7.5 on own tint |
| `--tehlike-zemin` | `#FFE7EC` | `#552634` | Error field | — |
| `--odak` | `#00574B` | `#7BE8C5` | Keyboard focus ring | 8.0 / 11.6 on canvas |
| `--perde` | `#102D2970` | `#000000A6` | Modal backdrop | Not a text surface |
| `--malakit` | `#00574B` | `#00574B` | Fixed-colour editorial poster | White 8.5 |
| `--filiz` | `#E1F686` | `#E1F686` | Signature action on malachite | Dark ink 12.4; malachite 7.2 |
| `--kayisi` | `#FFB36D` | `#FFB36D` | Illustration accent | Fixed ink approximately 8.3 |

Additional important combinations:

- Main text on card: **14.7:1 light**, **12.8:1 dark**.
- Secondary text on card: **6.5:1 light**, **8.2:1 dark**.
- Main text on primary tint: **12.6:1 light**, **9.4:1 dark**.
- White on the fixed end-call colour `#A92845`: **6.8:1**.
- The live camera caption surface is opaque `#102D29` with white text: **14.7:1**. Never rely on the underlying camera exposure for contrast.

### Instrument family fields

These are illustration surfaces, not action colours. They remain identifiable in both themes, like physical colour plates placed on different desks. Text and pictograms inside them always use fixed `#102D29`, not the theme-dependent text token.

| Token | Light / dark | Material | Family | Ink contrast |
|---|---|---|---|---|
| `--aile-telli` | `#FFD6A3` | Maple, amber | Telliler | 10.7:1 |
| `--aile-yayli` | `#FFC8C1` | Rosewood | Yaylılar | 9.9:1 |
| `--aile-klavyeli` | `#BFDDD9` | Celadon, enamel | Klavyeliler | 10.2:1 |
| `--aile-kamisli` | `#F5C5D7` | Dyed bellows | Serbest kamışlılar | 9.6:1 |
| `--aile-tahta` | `#CDE5A6` | Bamboo | Üflemeli tahtalar ve flütler | 10.8:1 |
| `--aile-bakir` | `#FFE388` | Polished brass | Üflemeli bakırlar | 11.6:1 |
| `--aile-davul` | `#FFBFA1` | Stretched hide | Davullar ve vurmalılar | 9.2:1 |
| `--aile-ezgili` | `#BBDFEF` | Hammered steel | Ezgili vurmalılar | 10.4:1 |
| `--aile-ses` | `#DFD3F9` | Mother-of-pearl | Ses | 10.3:1 |

Family ratios are approximate; all exceed 9:1. Do not assign the colours independently of the accompanying family names.

### Colour rules

- Malachite means an action or a relationship with the teacher. It does not mean a note was correct.
- Citron is reserved for the brand symbol, active sounds and a primary action on a malachite poster.
- Success always includes a check or text; error always includes a description.
- Do not put white type on the family colours or citron.
- A low-contrast hairline may separate content, but must never be the only clue that an input or radio control exists.
- Dark appearance is an explicit preference. No `prefers-color-scheme` query, no automatic switching at night.

---

## 03. Typography

### Families

**Display: Bricolage Grotesque Variable**, Google Fonts, SIL OFL.

Use its distinctive curves, slightly unexpected proportions and open counters to give the brand a contemporary editorial voice. Its personality is most effective at 28 px and above.

**Interface: Inter Variable**, Google Fonts, SIL OFL.

Use for running text, controls, technical readings, prices, navigation, captions and numbers. It keeps diagrams and musical instruction precise.

Self-host Latin and Latin Extended WOFF2 subsets of both families. Verify that the bundled files actually contain:

`Çç Ğğ İı Öö Şş Üü Ââ Îî Ûû â é ñ ß ẞ Łł Œœ`

Use `font-optical-sizing:auto` for Bricolage. Do not simulate bold with CSS. Use the complete variable weight ranges or the exact instances below.

For future Arabic, Persian, Urdu and Devanagari support, use platform-native script fallback until an appropriate licensed script-specific counterpart is chosen. Do not render those scripts with invented Latin-like letter spacing. The current two-font identity covers the launch languages.

### Mobile scale

| Role | Family | Weight | Size / line-height | Tracking |
|---|---|---:|---|---|
| Welcome | Bricolage | 750 | 46 / 47 | -0.045em |
| Wordmark | Bricolage | 750 | 24 / 28 | -0.04em |
| Page title | Bricolage | 700 | 34 / 37 | -0.035em |
| Question | Bricolage | 700 | 32 / 36 | -0.035em |
| Section | Bricolage | 700 | 23 / 27 | -0.025em |
| Feature card | Bricolage | 700 | 26 / 29 | -0.025em |
| Card name | Bricolage | 700 | 20 / 24 | -0.02em |
| Body | Inter | 450 | 16 / 24 | -0.01em |
| Body compact | Inter | 450 | 14 / 20 | 0 |
| Control | Inter | 650 | 16 / 21 | -0.01em |
| Small label | Inter | 600 | 13 / 18 | 0 |
| Metadata | Inter | 500 | 12 / 17 | 0 |
| Editorial index | Inter | 700 | 11 / 15 | 0.09em |
| Tab | Inter | 600 | 11 / 15 | 0 |
| Tuner note | Bricolage | 750 | 86 / 90 | -0.055em |
| Meter / BPM | Inter | 650 | 24–64 / 1.1 | -0.025em |
| Price | Inter | 700 | 17 / 22 | -0.02em |

Use `font-variant-numeric:tabular-nums lining-nums` for prices, minutes, timers, rhythm counts, cents, lesson counts, frequency and BPM.

### Wordmark

The logo is not a flattened image containing the Turkish name.

- Place the listening-lyre mark at 36–40 px beside the localised product name.
- Turkish: typography at 24 px.
- English: allow 21–23 px and a wider lockup.
- The name may wrap at a word boundary if language and accessibility scaling require it.
- Move the language button to its own aligned row when the lockup does not fit. Never truncate a brand name.
- In very narrow internal headers, the mark alone is sufficient.

---

## 04. Layout and foundations

### Frame

| Dimension | 360 wide | 390 wide | 430 wide |
|---|---:|---:|---:|
| Horizontal content inset | 16 | 20 | 24 |
| Content width | 328 | 350 | 382 |
| Two-column gap | 12 | 12 | 12 |
| Two-column width | 158 | 169 | 185 |
| Full-school shelf card | 158 | 169 | 185 |
| Minimum tap target | 44 | 44 | 44 |

The reference is 390 × 844 CSS px, with 47 px top and 34 px bottom safe areas. In implementation use `env(safe-area-inset-*)`, not fixed phone-specific padding.

Use logical properties throughout:

- `padding-inline`, `margin-inline-start`, `inset-inline-end`.
- `text-align:start` rather than `left`.
- `dir` on the document and local language changes.
- Mirror directional arrows, collection transitions and back buttons in RTL.
- Never mirror the logo, the instrument itself, the note sequence, fret diagrams, a tuner scale or the camera preview solely because the language changed.
- Isolate technical labels and prices with `<bdi>` where necessary.

### Spacing

Base step: **4 px**.

- 4: glyph-to-label, metadata.
- 8: related information, icon-to-text, badges.
- 12: card separation, compact groups.
- 16: standard card padding.
- 20: page padding and generous card padding.
- 24: section separation.
- 32: major editorial break.
- 40–48: welcome and onboarding breathing space.

### Corners

| Component | Radius |
|---|---:|
| Technical meter | 8 |
| Small illustration | 12 |
| Input / secondary compact action | 14 |
| Primary button | 16 |
| Standard card | 20 |
| Editorial feature | 24 |
| Sheet top corners | 28 |
| Chip / badge | Full pill |

Avoid placing rounded rectangles inside rounded rectangles unless their actions or hierarchy differ.

### Elevation

- Level 0: layout and inline groups; no shadow.
- Level 1: white cards; `0 3px 12px #102D2907`.
- Level 2: floating bottom controls and selected plans; `0 8px 28px #102D2912`.
- Level 3: sheets; `0 -12px 40px #102D291C`.
- Dark mode uses tonal separation and subdued outlines rather than large black shadows.

### Motion

| Event | Duration | Treatment |
|---|---:|---|
| Button press | 90 ms | 0.985 scale, subtle fill change |
| Selection | 150 ms | Border and fill change |
| Page transition | 220 ms | 12 px logical slide and fade |
| Sheet | 260 ms | Ease out, from bottom |
| Progress | 240 ms | Width interpolation |
| Correct note | 180 ms | Check appears, no confetti |
| Onboarding illustration | 480 ms once | Two layers separate by 8 px |

Use `cubic-bezier(.2,.75,.25,1)`.

The tuner and real-time playing measurements are functional displays, not decorative animation. Smooth the measurement data upstream without making the feedback lag noticeably.

Respect `prefers-reduced-motion`. Keep state changes, remove spatial motion and decorative pulses. No continuous animation on the home page.

---

## 05. Component specifications

### Primary button

- Minimum height 52 px, horizontal padding 20 px, radius 16 px.
- Inter 650, 16/21.
- Optional 20–22 px icon, 10 px gap.
- Background `--vurgu`, foreground `--vurgu-ustu`.
- On a malachite feature: citron background with fixed dark ink.
- Busy: status indicator replaces the trailing icon, label remains.
- Disabled: `--keten` with `--soluk`. Do not disable by applying opacity to the entire control.

### Secondary and tertiary actions

- Secondary: 48–52 px high, card surface, visible control border when needed.
- Tertiary: inline primary-colour text with a minimum 44 px hit area.
- Icon-only: 44 × 44 hit area; glyph 24 × 24.
- Destructive action: fully labelled, never only a red symbol.

### Chips

- Quick filters: 44 px hit height, visually 36–40 px.
- Small noninteractive badges: 24–28 px.
- Selected: primary tint, primary text, 2 px primary inset border or check.
- Unselected: white surface with control outline.
- Active filter removal: entire filter chip is the button; include an `×`.
- Horizontal groups scroll using native scrolling and show a partial next chip.

### Cards and illustration plates

The instrument is an editorial object, not an emoji inside a square.

**Full school**

- Large, full-colour illustration area.
- Name, place and family.
- Deep green `Tam okul · 6 ders` badge.
- Difficulty and hearing capability.
- Sharp, high-contrast instrument silhouette with an offset shadow and resonance rings.

**Starter school**

- Same illustration field at reduced visual complexity.
- Clear `Başlangıç · yakında` badge.
- No enabled lesson CTA until lessons exist.
- The instrument introduction and supported live-teacher interaction remain accessible.

**Meet**

- A lighter patterned plate with family pictogram and instrument initial where a unique silhouette is unavailable.
- Quiet `Tanış` badge.
- The entire card opens a useful introduction, never an empty placeholder.

Use the microphone symbol only for verified instrument-detection support. Accessible label examples: “Telefon tek notaları algılar”, “Telefon akorları algılar”, “Telefon ritmi algılar”.

### Bottom navigation

Four equal columns:

1. Çalış — rhythm bars.
2. Keşfet — compass.
3. Araçlar — tuning fork.
4. Hesap — person.

- 66 px content height plus bottom safe area.
- Selected icon sits in a 44 × 32 px mint lozenge, with selected label beneath.
- Navigation background is the card surface, separated by a decorative hairline.
- Preserve scroll location per tab.
- Live teacher is intentionally **not** a fifth tab. It is a contextual action on Practice, instrument detail and lessons.
- Hide the tab bar during onboarding, a full-screen lesson, live call, paywall and pushed detail screens.

### Sheets

- Maximum height `92dvh`.
- 28 px top radius, centred 36 × 4 grab handle.
- Header remains visible; content scrolls; actions sit above the safe area.
- Focus moves to the sheet heading. Background becomes inert.
- Return focus to the invoking control on dismissal.
- Support system back, a labelled close button and gesture dismissal where appropriate.
- A permission or purchase must never be accepted by dismissing a sheet.

### Inputs and search

- 52 px high, 16 px text, 16 px horizontal padding.
- Search icon 22 px.
- Clear button 44 px.
- Visible focus ring and real label, even when the visual cue is a placeholder.
- Turkish-aware matching: normalise case using the active locale and support spelling variants such as `saz` → `bağlama`, `ud` → `oud`.
- Preserve query and filters after opening and closing an instrument.
- Empty result: “Buna uygun bir enstrüman bulamadık.” + “Filtreleri temizle”.

### Progress and lesson path

- Lesson progress: current step label plus five or six segmented marks. Never colour alone.
- Daily practice: numeric fraction and circular progress.
- Streak: a small warm sun with a day count. No guilt-inducing broken-streak messages.
- Completed lessons: check plus text.
- Current lesson: mint row, visible step number and continuation action.
- Future lessons: numbered white rows. Do not invent locks.
- Path rows have a minimum 52 px height; the compact home preview uses 44–48 px.

### Accessibility

- Use actual buttons and links, not clickable `div`s.
- Mark decorative background SVGs `aria-hidden="true"`.
- Give a meaningful chord diagram a textual equivalent, including strings, frets and fingers.
- Focus ring: 3 px with a 3 px offset; on a green poster, use a citron or white ring.
- Do not announce the tuner at display-frame frequency. Announce stabilised note/state changes at sensible intervals.
- `aria-live="polite"` for actionable lesson feedback.
- Screen reader labels for elapsed/remaining time include the unit.
- Support text enlargement: grow rows, wrap titles, change paired buttons to stacked buttons. Do not shrink body text to keep everything above the fold.
- Test 360, 390 and 430 widths, 200% text, VoiceOver, TalkBack and RTL with long translated strings.

---

## 06. Explore: a genuine catalogue, not a filter wall

### Page architecture

Keşfet is a single vertical page. The illustrated discovery sections are entry points into the same catalogue data; they do not represent new content types.

| Order | Section | Presentation |
|---|---|---|
| 1 | Keşfet | Page title and catalogue count |
| 2 | Search | “130 enstrüman içinde ara” |
| 3 | Sana uygun enstrümanı bul | High-contrast malachite quiz banner, 6 questions / 1 minute |
| 4 | Quick filters | Tam okul, Kolay başlangıç, Uygun bütçe, Sessiz çalışma, Yükselen |
| 5 | Hocayla baştan sona | Six largest illustrated cards in a horizontal rail |
| 6 | Dünyayı dolaş | Eleven patterned regional collection tiles |
| 7 | Ailelerine göre | Two-column family grid with pictograms and counts |
| 8 | Yükselenler | Nine smaller horizontal discovery cards |
| 9 | Hedefine göre | Seven illustrated goal tiles |
| 10 | Tüm enstrümanlar | A–Z, result count, sort and filter sheet |

The HTML contains all sections inside the same scrollable Explore frame. The first fold intentionally prioritises search, recommendation, the usable schools and the beginning of the world atlas.

### The six launch schools

Default shelf order for the Turkish market:

1. Gitar
2. Bağlama
3. Piyano
4. Keman
5. Ukulele
6. Bas gitar

Keep all six visible by scrolling. For another market, change editorial ordering, not the UI. Avoid declaring a global ranking unless its measurement is current and sourced.

### Eleven world collections

Use the same geometric vocabulary, with different colours and musical construction patterns per region. Avoid implying exclusive national ownership of instruments.

| Region | Visual motif | Representative entry points |
|---|---|---|
| Anadolu ve Kafkasya | Long-neck frets / amber | Bağlama, kanun, ney, kaval, duduk, darbuka, kemençe |
| Arap dünyası ve Kuzey Afrika | Pear-body rosette | Ud, rebab, riq, guembri |
| İran ve Orta Asya | Paired resonators | Tar, setar, santur, kamancheh, daf, dombra, komuz |
| Güney Asya | Concentric drum circles | Sitar, tabla, bansuri, harmonium, veena |
| Çin | Fanned strings | Guzheng, erhu, pipa, dizi, guqin |
| Japonya ve Kore | Long parallel bridges | Koto, shamisen, shakuhachi, taiko, gayageum |
| Güneydoğu Asya | Tuned bronze arcs | Gamelan, angklung, đàn bầu |
| Avrupa | Keyboard divisions | Gitar, piyano, keman, çello, akordeon, flüt, arp |
| Latin Amerika ve Karayipler | Repeated percussion facets | Charango, cajón, conga, marimba, steelpan, bandoneon |
| Afrika | Alternating lamellae | Kora, djembe, kalimba, mbira, balafon |
| Kuzey Amerika ve Okyanusya | Circular rim and strings | Bas gitar, ukulele, banjo, bateri, didgeridoo |

The patterns are derived from instruments, **not** from borrowed religious or ethnic motifs.

### Family and music-system navigation

All nine families appear in the grid. Use their full localised names where space permits, wrapping long labels instead of abbreviating them to meaningless terms.

Counts must come from the production catalogue. The family count figures in the HTML are illustrative layout data summing to 130; they are not an audited breakdown of the unavailable full catalogue.

Music systems belong in the filter sheet and instrument metadata:

- Batı · 12 eşit ses
- Makam
- Raga
- Doğu Asya pentatoniği
- Gamelan
- Ritim

Do not treat music system and geographic location as interchangeable.

### Rising

Use the supplied editorial set:

Handpan, ocarina, erhu, bas gitar, kalimba, tabla, guzheng, djembe, sitar.

Show “Yükselenler”, not an invented percentage rise or fabricated live trend graph.

### Goals

- Şarkılara eşlik
- Grup ve sahne
- Klasik müzik
- Halk ve gelenek
- Caz ve doğaçlama
- Rahatlamak için
- Ritim tutmak

A goal opens a normal filtered collection.

### Filter sheet

Order:

1. Öğrenme içeriği: Tam okul / Başlangıç okulu / Tanış.
2. Başlama kolaylığı: Kolay / Orta / Zor.
3. Bütçe: Düşük / Orta / Yüksek.
4. Yaşam tarzı: Sessiz çalışılabilir / Taşınabilir.
5. Aile.
6. Bölge.
7. Müzik sistemi.

Multi-select within a category uses OR; categories combine with AND.

Fixed bottom actions: “Temizle” and dynamically calculated “18 enstrümanı göster”.

Selected filters appear above collection results as removable chips. Sort choices: Önerilen, A–Z, Başlaması kolay, Bütçeye göre.

When a user searches or applies a quick filter, show the relevant results immediately below the search controls instead of forcing them through every editorial shelf. Clearing returns to discovery mode.

The A–Z segment in the visual prototype demonstrates representative rows rather than fabricating the complete set of 130 records. Bind it to the actual catalogue and calculate all counts, layers, hearing flags, budget, difficulty and goal matches from data.

---

## 07. Onboarding

### Flow

```text
Welcome
  → 13+ and privacy
  → Select one of six schools
       ├─ School → Instrument detail → First lesson
       ├─ Quiz → Six answers → Three matches → Instrument detail
       └─ Browse → Explore
```

### Welcome

The first screen is already the brand experience. The top half is an illustrated listening atlas, not a permissions request.

The language button displays the current language in its own script. Default to the supported system locale; use English as fallback. A manual selection overrides the device language until changed in Hesap.

“Başla” is the sole primary CTA. The free minutes and no-account statement are supporting information, not another competing action.

### 13+ and privacy step

White sheet or full-screen white card, small mint shield pictogram, 30 px heading.

**“Başlamadan önce”**

“13 yaşında veya daha büyük olmalısın. Ders ilerlemen bu telefonda tutulur. Ücretsiz alıştırmalarda çaldığın sesleri telefonun analiz eder.”

- Unchecked confirmation: “13 yaşında veya daha büyüğüm.”
- Visible “Gizlilik Politikası” and “Kullanım Koşulları” links.
- Primary: “Devam et”.
- Secondary: “Geri dön”.

Request microphone or camera access only at the moment it is required. The standard onboarding consent is not a substitute for the live-teacher disclosure.

### School selection

The six illustrations make the selection visual and immediate. A tap opens a school; there is no disabled footer waiting for a radio selection.

Quiz and catalogue actions receive separate, generously spaced rows.

### Quiz

Six short, accessible choices covering:

1. Musical goal.
2. Preferred sound/style.
3. Physical interaction with the instrument.
4. Noise constraints.
5. Starting budget.
6. Portability.

A selected answer shows a check and enables Continue. Back preserves answers.

Use existing metadata to rank matches. Do not invent psychological certainty, aptitude scores or “97% compatible” badges. Explain matches using actual properties, e.g. “Taşınabilir”, “Düşük bütçe”, “Şarkılara eşlik”.

A Meet result uses “Enstrümanı tanı” rather than “Derse başla”. A Starter result explicitly says that lessons are coming.

---

## 08. Practice and learning

The most frequent task is continuing a lesson. It gets the largest primary action.

### Home hierarchy

1. Friendly greeting and active-instrument switcher.
2. Continuation poster: instrument, lesson, title, current step, progress.
3. Live-teacher minutes and immediate entry.
4. Daily goal and consecutive practice days.
5. Next three lessons.
6. Tuner and metronome.

Persist progress locally, per instrument. Never display a fabricated personal name.

When there is no progress, replace “Kaldığın yerden devam” with “İlk dersine başla”. For a new user with no instrument, use “Enstrümanını seç”.

### Instrument screen

The hero is a miniature catalogue plate. Below it:

- Layer, instrument and region.
- Short description, how it is played.
- Supported tunings.
- Çırak lesson path and local progress.
- Contextual primary live-teacher action.

The free route remains obvious: lesson rows are actionable regardless of plan or minute balance.

### Chord screen

The instructional surface is light, with enough space to see the diagram at arm’s length.

For Em:

- Strings, from low to high: `6 5 4 3 2 1`.
- Open/fret positions: `0 2 2 0 0 0`.
- Fingers 2 and 3 on the fifth and fourth strings.
- A neutral state distinguishes a string not detected from a string detected as incorrect.
- Actionable feedback is more important than a score.

In the reference state the sixth string has not yet been detected, hence five detected strings and four clean ones. The third string is muffled.

### Tuner and metronome

On Tools, use an accessible two-option segment: Akort / Metronom.

The tuner is an instrument panel:

- Instrument and tuning selectors.
- Live note and octave.
- Linear cents scale from -50 to +50.
- Strong centre mark and signed number.
- Human instruction: “Biraz tiz. Teli hafifçe gevşet.”
- String selector and reference sound.

Thresholds should be based on the actual audio engine. A sensible starting visual state is ±5 cents for “Akort tamam”, with a stable reading required before changing state.

For metronome, reuse the same surface, large tabular BPM, 44 px minus/plus controls, equally weighted beat choices, tempo slider, tap-tempo action and primary start/stop.

---

## 09. Live teacher

### Before a first call

Use a separate, dismissible consent sheet:

**“Canlı hocayla çalış”**

“Canlı hoca bir yapay zekâdır. Sesin, ön kameradan birkaç saniyede bir alınan görüntüler ve telefonunun müzik analizleri, sana geri bildirim verebilmesi için yapay zekâ hizmetine gönderilir.”

List:

- Mikrofon · Konuşmanı ve çaldığın sesi duymak için.
- Kamera · Elini ve duruşunu kontrol etmek için.
- Ders bilgisi · Kaldığın yerden devam etmek için.
- Available minutes, visibly above the action.

Buttons: “İzin ver ve başla” and “Şimdi değil”.

Link to the actual privacy policy. The final production copy must identify the applicable AI data recipient and accurately describe retention, processing and any third-party sharing. Do not promise that camera frames or audio are never stored without confirming the complete processing pipeline.

If microphone or camera access is denied, explain how to allow it in system settings and offer a return to the free lesson.

### During a call

The front camera occupies the entire screen. In the prototype it is represented by a neutral, locally drawn subject and instrument silhouette.

Three clearly differentiated states:

| State | Label | Visual cue |
|---|---|---|
| Listening | Seni dinliyorum | Microphone and three bars |
| Instructor speaking | Hoca konuşuyor | Lyre symbol and caption |
| User turn | Sıra sende: 4 vuruş say | Four beat markers and instruction |

- Remaining minutes are always readable.
- Captions sit on a solid dark-green surface. Never put white text directly on arbitrary video.
- Keep the camera centre unobstructed for hands and posture.
- End call is a large, unambiguous red action with text.
- Release active camera and microphone tracks when a call ends.
- On connection loss, show “Bağlantı kesildi” and only report consumed minutes confirmed by the live-session system.
- At zero minutes, end live interaction gracefully, retain the lesson position, and offer free practice or purchase. Do not automatically charge or automatically buy another pack.

---

## 10. Subscription and purchasing

### Product positioning

The subscription pays for the teacher's time, **not** access to the catalogue or ordinary listening lessons.

Do not obscure the free option or treat the ten free minutes as a recurring trial.

### Store configuration

| Product | Turkey | United States |
|---|---|---|
| Hoca monthly | 349,99 TL / ay · 45 dk/ay | $12.99 / month · 60 min/month |
| Usta monthly | 499,99 TL / ay · 65 dk/ay | $19.99 / month · 150 min/month |
| Hoca yearly | 2.999,99 TL / yıl · 45 dk/ay | $99.99 / year · 60 min/month |
| 10-minute pack | One-time, non-expiring | One-time, non-expiring |
| 30-minute pack | One-time, non-expiring | One-time, non-expiring |

**Annual saving compared with twelve Hoca monthly charges:**

- Turkey: `349,99 × 12 − 2.999,99 = 1.199,89 TL`, approximately **29%**.
- US: `$12.99 × 12 − $99.99 = $55.89`, approximately **36%**.

Annual plans grant the stated allowance each month, not a single annual lump sum.

The supplied brief does not include pack prices. In the HTML, the pack row is a non-purchasing entry to the priced pack options. Fetch the localised prices from the store before enabling any final pack purchase. Do not ship invented prices or allow a purchase button with a missing price.

### Paywall requirements

- Offer a clear close control before purchase.
- Use a radio group and an explicit, price-labelled CTA.
- Show the actual annual total more prominently than a calculated monthly equivalent.
- Price, currency, period and allocation come from the same store offering configuration. Market-specific minutes must not be derived from UI language.
- Calculate savings from the current local Hoca products. Hide the comparison if one price is missing or currencies differ.
- Use RevenueCat's store-localised `priceString` for displayed prices.
- Show subscription duration, included live time and regular renewal behaviour.
- Provide functional Terms of Use and Privacy Policy links and Restore Purchases.
- Provide subscription management in Account for active subscribers.
- Do not guarantee that a consumable balance can be restored through a store's restore operation. With no app accounts, the minute ledger and device-transfer behaviour must be resolved and clearly documented before launch.
- Make the distinction between monthly entitlement minutes and purchased non-expiring minutes explicit.
- A cancelled store confirmation returns to the paywall without an error.
- Network failure: “Fiyatlar şu anda alınamadı.” + “Yeniden dene”.
- Pending payment: show pending state, do not present the entitlement as active.
- Successful purchase: acknowledge once and return to the originating lesson or account context.

**Turkish renewal copy**

“Abonelik, iptal etmediğin sürece aynı dönem için otomatik yenilenir. Ücret mağaza hesabından alınır. Yenilemeyi mağaza ayarlarından istediğin zaman, bir sonraki dönemden en az 24 saat önce kapatabilirsin.”

**English**

“Subscriptions renew automatically for the same period unless cancelled. Payment is charged to your store account. You can manage or cancel your subscription in your store settings at least 24 hours before renewal.”

Use platform-appropriate store terminology. Make legal links available before purchase. The design accommodates Apple 3.1.2 disclosures; actual store configuration, privacy disclosures and purchase behaviour still require release review.

---

## 11. Illustration system

### Current release-ready vector treatment

Each instrument is a small museum plate:

1. A flat family-colour rectangle.
2. Two to four low-contrast resonance rings.
3. An angled, carefully constructed instrument.
4. A small offset shadow in dark mineral green.
5. No text over the central silhouette.
6. Optional family pictogram in a clear corner.

The six launch instruments have their own vector construction in `ekranlar.html`. Other instruments can launch with a family pictogram, large initial and engraved ring field. These are deliberate catalogue graphics, not loading skeletons.

### Image generation prompt template

```text
Create one isolated editorial museum illustration of a
{instrument_name}, specifically the {local_variant} associated
with {region_and_tradition}.

This is a plate in a premium contemporary atlas of musical
instruments, from a collection of 130 consistently illustrated
objects.

Accurately depict:
{body_geometry}
{string_or_key_or_hole_count}
{bridge_neck_headstock_or_mouthpiece}
{essential_regional_construction_details}
{real_materials_and_colours}

Art direction: precise cut-paper and screen-printed editorial
illustration, natural material colours, restrained vector-like
shapes, subtle visible wood grain or metal highlights, one
consistent soft directional light from the upper left, minimal
edge shading, rich dark-green detail accents. Warm and cultured,
not cartoonish. The instrument is the only subject.

Composition: near-orthographic front three-quarter view.
Show the complete instrument, including all extremities.
For elongated instruments the body sits lower left and the
neck or tube points upper right at approximately 35 degrees.
For keyboards and broad instruments use a restrained
three-quarter frontal view.

The silhouette fills approximately 80% of a landscape 5:3
canvas, with at least 8% clear margin. Transparent background.
No floor, no environment, no frame, no printed labels, no
letters, no music notes, no hands, no people, no decorations,
no logos, no invented ornamentation, no dramatic perspective,
no photographic depth of field.

Preserve the instrument's structural accuracy even where it
conflicts with a decorative preference.
```

### Production rules

- Generate 1600 × 960 masters or larger; export transparent WebP/AVIF where supported.
- Supply 400, 800 and 1200 px widths.
- Do not bake the family background, resonance rings or UI text into the image.
- Use the same reference illustration, model version, lighting and palette across the entire set.
- Build six approved reference images before generating the remaining 124.
- Establish a silhouette check: a knowledgeable reviewer must recognise each instrument at 96 px.
- Review all string counts, bridges, keys, sound holes, fingerboards, paired courses, drum membranes and cultural variants.
- Never use a six-string acoustic guitar as a generic picture of every plucked instrument.
- Store per-image focal point and scale for hero, card and row crops.
- Voice uses a purely abstract resonance illustration rather than a stock singer.
- Respect authentic instrument variations. Do not add a country's flag, costume or tourist landmark to distinguish its music.

---

## 12. Iconography, app icon and splash

### Interface icons

All outline icons in the supplied sprite use:

- `viewBox="0 0 24 24"`
- 1.85 px stroke
- Round caps and joins
- No fill unless deliberately specified
- Approximately 2 px outer optical margin

The complete path data, including all nine family pictograms, is inside the `ekranlar.html` SVG sprite. Reuse it as a Svelte `Icon` component with a typed name and an accessible label on the parent control.

### Brand symbol: Dinleyen lir

Two nested U-shaped strings form a contemporary lyre. The floating central circle represents the person, a sounding note and the focus of the teacher's attention.

The mark is intentionally symmetrical. It does not change with the language, alphabet or direction of the interface.

### App icon

- Full-bleed malachite.
- Two ivory strings.
- One citron listening point.
- Large optical margins and a strong central silhouette.
- No letters, national references or AI sparkles.
- Keep the store asset square; the OS provides the mask.
- Rasterise the supplied vector at 1024 × 1024 for App Store submission. The background is opaque.
- For Android adaptive icons, separate foreground and background and check the foreground against the platform safe zone before export.

### Splash

- Light mode: `#F4F8F7` background, transparent `isaret.svg` at 108 px, centred slightly above the optical middle.
- Dark mode, if already selected: dark canvas with the reversed ivory/citron mark.
- No marketing sentence, spinner or mandatory delay.
- Transition to the matching welcome or practice header, without waiting for live services or catalogue images.

---

## 13. Turkish and English microcopy

| Screen | Turkish | English |
|---|---|---|
| 01 Welcome | **Sen çal. Hocan yanında.** / Başla | **You play. Your teacher is right here.** / Get started |
| 02 School choice | **Ne çalmak istiyorsun?** / Bana uygun olanı bul | **What would you like to play?** / Find my instrument |
| 03 Quiz | **Ellerinle ne yapmayı seversin?** / Devam et | **What do you enjoy doing with your hands?** / Continue |
| 04 Quiz results | **Sana en uygun üç enstrüman** / Bununla başla | **Three instruments that suit you** / Start with this |
| 05 Practice | **Merhaba!** / Kaldığın yerden devam / Derse devam et | **Hello!** / Pick up where you left off / Continue lesson |
| 06 Explore | **Keşfet** / Sana uygun enstrümanı bul | **Explore** / Find your instrument |
| 07 Collection | **Anadolu ve Kafkasya** / Filtrele | **Anatolia and the Caucasus** / Filter |
| 08 Instrument | **Bağlama** / Canlı hocayla başla | **Bağlama** / Start with a live teacher |
| 09 Lesson | **İlk akor: Mi minör (Em)** / Canlı hocaya sor | **Your first chord: E minor (Em)** / Ask your live teacher |
| 10 Live teacher | **Seni dinliyorum** / Görüşmeyi bitir | **I'm listening** / End session |
| 11 Tuner | **Akort** / Telin sesini dinle | **Tuner** / Hear the reference note |
| 12 Paywall | **Hocanla daha çok çalış** / Yıllık abone ol | **Spend more time with your teacher** / Subscribe annually |
| 13 Account | **Hesap** / Planı yönet / Satın alımları geri yükle | **Account** / Manage plan / Restore purchases |
| 14 Dark practice | **Görünüm: Koyu** / Derse devam et | **Appearance: Dark** / Continue lesson |

Additional language strings:

| Turkish | English |
|---|---|
| Müzik Hocam | My Music Teacher |
| Çalış · Keşfet · Araçlar · Hesap | Practice · Explore · Tools · Account |
| Canlı hoca | Live teacher |
| 42 dk kaldı | 42 min left |
| Bir defaya mahsus 10 dakika ücretsiz | 10 free minutes, once |
| Tam okul | Full school |
| Başlangıç okulu · yakında | Starter school · coming soon |
| Tanış | Meet |
| Telefonun dinliyor | Your phone is listening |
| 5 telden 4'ü temiz. 3. tel boğuk. | 4 of 5 strings sound clear. String 3 is muted. |
| Biraz tiz. Teli hafifçe gevşet. | Slightly sharp. Loosen the string a little. |
| Henüz bir ses duyamadım. | I haven't heard a note yet. |
| Hoca konuşuyor | Your teacher is speaking |
| Sıra sende: 4 vuruş say | Your turn: count 4 beats |
| İlerlemen bu telefonda saklanır. | Your progress stays on this phone. |
| Hesap açman gerekmez. | No sign-up needed. |
| Dakika paketlerinin süresi dolmaz. | Minute packs never expire. |
| Açık / Koyu | Light / Dark |

---

## 14. Svelte 5 implementation map

Suggested component boundaries:

```text
AppShell
  SafeArea
  PageHeader
  TabBar
  BottomSheet
  Icon
  BrandMark
  BrandLockup

Catalogue
  InstrumentPlate
  InstrumentCard
  FamilyTile
  RegionTile
  CollectionShelf
  FilterChip
  FilterSheet
  LayerBadge
  InstrumentList

Practice
  ContinuePoster
  TeacherEntry
  DailyGoal
  LessonPath
  StepProgress
  ChordDiagram
  ListeningFeedback
  TunerMeter

Commerce
  PlanOption
  MinutePackOption
  PurchaseFooter
  SubscriptionSummary
```

The HTML is a static, scrollable design board. It intentionally contains no application logic or network purchase actions. The selected answers, current lesson, minute balance, practice days and catalogue difficulty assignments demonstrate interface states. Connect them to real application data rather than shipping them as defaults.
