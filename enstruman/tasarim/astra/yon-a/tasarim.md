# Müzik Hocam — Tasarım sistemi 1.0

**Creative direction: Canlı ve neşeli / The moment it clicks**

## 01. Brand idea — five lines

1. Learning music feels best when someone responds to what you just played.
2. Our symbol is a pair of notes connected by a bouncing, elastic line: a musical conversation.
3. Electric pear is the colour of that moment of connection; deep pine gives it confidence and warmth.
4. Oversized instrument illustrations, unexpected colour pairings and rhythmic details make the catalogue feel worth exploring.
5. The teacher is encouraging, specific and human in tone, while always being identified honestly as AI.

---

## 02. Visual identity

### The decision: electric pear

The brand colour is **`#BEF544`**, a saturated yellow-green. Not a pastel mint, not a conventional education-app green, and not a dark-background neon effect.

It works as a large architectural surface, not just a button colour. The first screen is unmistakably lime from the very first pixel. The home lesson card, active exercises, teacher symbol and subscription selection carry that recognition through the product.

Deep pine replaces conventional black for typography. Bubblegum pink, marigold, apricot and pool blue provide the musical accents.

The distinctive grammar is:

- **Lime means the main action or the current musical activity.**
- **Pink means the live teacher.**
- **Family colours mean discovery.**
- **White means information and controls.**
- **Deep pine means confidence, structure and legibility.**

Pink does not mean AI-generated content indiscriminately. It specifically identifies moments when the learner is interacting with the teacher.

Avoid gradients, glass cards, floating 3D emoji, grain, photographic stock imagery and decorative music notation behind reading content.

### Symbol and wordmark

The symbol is called **Karşılık / Response**. Its two noteheads sit at different heights. The elastic beam joins them, while the two short strokes suggest the sound arriving.

The wordmark is typeset, not drawn:

- Bricolage Grotesque 800
- Tracking: `-.045em`
- Line-height: `1.02`
- Turkish: `Müzik Hocam`
- English: `My Music Teacher`
- German: `Mein Musiklehrer`

Never squeeze the name horizontally. At small widths the symbol can stand on its own. The translated wordmark may occupy two lines.

The mark is not an `M`, a monogram or a language-specific illustration.

---

## 03. Colour system

Contrast ratios below are approximate WCAG relative-luminance ratios, rounded to one decimal. Paired foregrounds are measured against the surfaces named in the last column. Decorative separators and scrims are not semantic indicators.

| Token | Light | Dark | Use and contrast |
|---|---|---|---|
| `--kagit` | `#FFFEF9` | `#10211E` | App canvas |
| `--beyaz` | `#FFFFFF` | `#19312B` | Cards, sheets, navigation |
| `--murekkep` | `#102E28` | `#F6FFF5` | Main text on canvas: 14.4:1 / 16.3:1; surface: 14.5:1 / 13.5:1 |
| `--ikincil` | `#49605A` | `#C1D4CB` | Secondary on canvas: 6.7:1 / 10.7:1; surface: 6.8:1 / 8.9:1 |
| `--cizgi` | `#DDE6DF` | `#354E45` | Decorative dividers only |
| `--soluk` | `#596C65` | `#A5BBB1` | Disabled text on surface: 5.6:1 / 6.8:1 |
| `--kontrol-cizgi` | `#71857D` | `#829D92` | Unselected control outlines on surface: 3.9:1 / 4.7:1 |
| `--keten` | `#F0F5EF` | `#223D35` | Subtle fill; main text approximately 13:1 / 11:1 |
| `--vurgu` | `#BEF544` | `#BEF544` | Brand field and CTA; with `--vurgu-ustu`: 11.3:1 |
| `--vurgu-ustu` | `#102E28` | `#102E28` | Fixed foreground on lime and illustration fields |
| `--vurgu-yazi` | `#216136` | `#BEF544` | Action text on surface: 7.4:1 / 10.8:1 |
| `--vurgu-zemin` | `#EAFAC7` | `#304620` | Selected background; action text: 6.7:1 / 8.0:1 |
| `--basari` | `#006344` | `#76E9AE` | Positive feedback |
| `--basari-zemin` | `#D1F8E5` | `#143F32` | With success text: 6.4:1 / 7.8:1 |
| `--uyari` | `#773C00` | `#FFCB70` | Musical correction, not an error |
| `--uyari-zemin` | `#FFE9BD` | `#4E3416` | With warning text: 7.3:1 / 7.7:1 |
| `--tehlike` | `#AC2048` | `#FF9FB6` | Destructive actions and errors |
| `--tehlike-zemin` | `#FFE4EC` | `#512333` | With danger text: 5.7:1 / 6.6:1 |
| `--odak` | `#075DB5` | `#82D9FF` | Focus on surface: 6.5:1 / >8:1 |
| `--perde` | `#102E2866` | `#06100ECC` | Modal backdrop; not a text surface |
| `--hoca` | `#FFAFD4` | `#FFAFD4` | Teacher surface; fixed pine text: ~8.6:1 |
| `--sari` | `#FFDA57` | `#FFDA57` | Decorative sun, achievement accent |
| `--cam` | `#9CE6FF` | `#9CE6FF` | Decorative blue accent |

**Important:** lime on white does not have sufficient contrast to identify a control by itself. Primary controls have a pine outline, readable pine label and clear shape. The visual selection of a lime control also includes a checkmark or a distinct dark border. Never use white text on lime.

### Instrument family colours

These are illustration-field colours, not text colours. Use fixed `#102E28` artwork and text on them in both modes.

| Token | Light and dark | Family |
|---|---|---|
| `--aile-telli` | `#FFAFD4` | Telliler |
| `--aile-yayli` | `#FFC178` | Yaylılar |
| `--aile-klavyeli` | `#9CE6FF` | Klavyeliler |
| `--aile-kamisli` | `#D2BEFF` | Serbest kamışlılar |
| `--aile-tahta` | `#87E8CB` | Üflemeli tahtalar ve flütler |
| `--aile-bakir` | `#FFDA57` | Üflemeli bakırlar |
| `--aile-davul` | `#FF987F` | Davullar ve vurmalılar |
| `--aile-ezgili` | `#BFE789` | Ezgili vurmalılar |
| `--aile-ses` | `#EAC9FF` | Ses |

All nine fields provide at least approximately 6.9:1 with the illustration foreground.

Do not reassign these colours by screen. A user should eventually recognise a family by its visual treatment, even before reading its label.

### Dark theme

The dark theme is a manually selected alternative, not a separate visual identity.

- First launch always uses Açık.
- Ignore `prefers-color-scheme`.
- Store the explicit selection locally.
- Apply `data-gorunum="koyu"` to the root element.
- Switch `color-scheme` for native controls.
- Keep brand, art and teacher fields colourful.
- Replace elevation with surface separation and subtle strokes.
- No dark lesson stage in the light theme.

---

## 04. Typography

Two self-hosted Google Fonts families, both OFL.

### Display: Bricolage Grotesque

Variable, 400–800. Use 700 and 800 for headings. The unconventional curves and generous counters provide the personality of the product.

### Body: Inter

Variable, 400–800. Use 400, 500, 600 and 700. Works for feedback, plan details, settings and dense catalogue metadata. Use `tnum` for changing numbers.

Self-host the Latin and Latin Extended glyph ranges. Include Romanian, Polish and Turkish characters when subsetting. Do not assume the regular Latin subset covers Turkish.

When introducing Arabic, Persian, Urdu or Hindi, add script-appropriate font resources for those locales. The layout and font tokens accommodate this without applying Latin tracking or synthetic weights to those scripts.

| Style | Family | Weight | Size / line height | Tracking |
|---|---|---:|---|---|
| Welcome | Bricolage | 800 | 48 / 48 | −0.045em |
| Display | Bricolage | 800 | 36 / 38 | −0.04em |
| Screen title | Bricolage | 800 | 32 / 35 | −0.035em |
| Hero card | Bricolage | 800 | 27 / 29 | −0.03em |
| Section | Bricolage | 800 | 22 / 25 | −0.025em |
| Card title | Bricolage | 750 | 19 / 23 | −0.02em |
| Body | Inter | 400–500 | 16 / 24 | −0.01em |
| Body compact | Inter | 500 | 14 / 20 | 0 |
| Button | Inter | 700 | 16 / 21 | −0.015em |
| Tag | Inter | 650 | 12 / 16 | 0 |
| Navigation | Inter | 650 | 12 / 16 | 0 |
| Tuner note | Bricolage | 800 | 88 / 88 | −0.045em |
| Prices | Inter | 750 | 17 / 22 | −0.02em |
| Timer / BPM | Inter | 700 | 32 / 36 | −0.03em |

Do not uppercase long Turkish labels using English case conversion. Use localized strings with the correct `lang` attribute.

---

## 05. Layout and space

### Frame

Reference at 390 × 844 CSS pixels:

- Status safe area: 47
- Bottom safe area: 34
- Content inset: 20
- Content width: 350
- Bottom navigation content: 66
- Total navigation including safe area: 100

| Viewport | Inset | Content width |
|---|---:|---:|
| 360 | 16 | 328 |
| 390 | 20 | 350 |
| 430 | 24 | 382 |

The production implementation uses `env(safe-area-inset-*)`. The HTML presentation deliberately simulates these insets instead.

### Space scale

`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`

- Icon to associated text: 8
- Related controls: 8–12
- Card padding: 16
- Hero padding: 20
- Section separation: 24
- Dense settings rows: 52 minimum
- Standard instrument list rows: 100–116

### Shape language

| Use | Radius |
|---|---:|
| Tiny visual tags | 8 |
| Inputs and compact controls | 14 |
| Standard buttons | 18 |
| Standard cards | 22 |
| Highlight cards | 28 |
| Hero and bottom sheets | 32 |
| Pills | 999 |

Only primary actions and a few featured illustrations have a tactile solid offset. Avoid turning every card into a sticker.

### Elevation

- Surface 0: no shadow.
- Surface 1: `0 3px 12px #102E280A`, 1px decorative border.
- Floating action: `0 3px 0 #102E28`.
- Sheet: `0 -12px 40px #102E281F`.
- Dark mode: surface contrast rather than diffuse shadows.

---

## 06. Components

### Buttons

**Primary**

- Minimum 56px high.
- 20px horizontal padding.
- 18px radius.
- Lime field, pine text, 1.5px pine outline.
- 3px pine solid bottom offset.
- On press, translate 2px down and reduce offset to 1px.
- Arrow or play icon at logical end/start as appropriate.

**Secondary**

- Minimum 52px high.
- Surface fill with 1.5px control outline.
- Same foreground and type hierarchy.
- No offset.

**Compact**

- Minimum 44px.
- Horizontal padding 14px.
- Rounded to a pill.

**Destructive**

- Danger fill with white text in light mode.
- Explicit verb and icon.
- The end-call button always uses the fixed dark-rose/white pair for camera reliability.

**Disabled**

- Subtle fill, disabled text, control border.
- No opacity applied to the entire element.
- Remove offset.
- Include an explanation when the reason is not obvious.

**Loading**

Reserve button width. Replace the leading icon with a small progress indicator. Keep the purchase period and price visible during purchase processing.

### Chips

- 44px interactive hit area.
- 36–40px visual pill where space is limited.
- 13–14px semibold.
- Unselected: card surface and identifiable control outline.
- Selected: primary tint plus dark outline and check.
- Horizontally scrollable shelves use a visible partial next chip.
- Removable chips include an accessible remove action.

Noninteractive metadata badges do not need 44px height.

### Instrument cards

Three presentations share one data component.

**Featured:** 208px wide, art 116–132px tall, 22px outer radius, full metadata.

**Collection:** horizontal card, 92–104px art field, remaining width for a wrapping title, origin, layer and difficulty.

**Compact:** 72px art, two-line content, used for quiz results and search suggestions.

Visual differences:

- Full school: saturated art, instrument-specific illustration, rhythmic spark marks, lime layer badge.
- Starter: family field, instrument or family pictogram, warm coming-soon badge.
- Meet: softer family field, bold family pictogram or illustration, neutral badge.

Meet is never disabled. Its action opens the introduction. A Starter instrument opens its available introduction, not an unavailable lesson flow.

The phone-listening icon is a five-bar waveform, not a microphone permission action. Its accessible label must reflect the actual available detector: single notes, chords or percussion.

### Navigation

Four equally sized tabs with 24px stroke icons.

- Çalış: bouncing musical note.
- Keşfet: compass.
- Araçlar: tuning sliders.
- Hesap: profile outline.

Selected tab: pine icon on a lime rounded rectangle, bold text, `aria-current="page"`.

Inactive: secondary icon and text.

No floating fifth tab. The teacher already has distinct, prominent entry points on home, instrument and lesson screens.

Allow labels to wrap to two lines for translated navigation rather than clipping.

### Sheets

- Width 100%, top radius 32px.
- 24px horizontal padding.
- 6px × 40px decorative grabber.
- Maximum 90dvh, independently scrolling body.
- Footer buttons remain reachable above the bottom inset.
- Close target 44px.
- Escape, Android Back and explicit close supported.
- Trap focus and return it to the original trigger.

### Search and inputs

- Height minimum 52.
- 16px type to prevent automatic iOS zoom.
- Leading 22px icon.
- 14px radius.
- Explicit accessible label rather than placeholder-only semantics.
- Clear action has its own 44px target.
- Focus: 3px `--odak`, 3px offset and contrasting separation.

### Progress

- Home lesson: explicit `Adım 2/4` and progress bar.
- Lesson steps: completed solid dots, current elongated segment, future outlined dots.
- Daily goal: numeric minutes plus ring.
- Never rely solely on colour for success or correction.
- Use `progress` or `role="progressbar"` where meaningful.

### Lists

- Use grouped surfaces with internal dividers.
- Minimum 52px settings rows.
- Whole row is the tap target except for independently operable switches.
- Trailing values and chevrons align to inline-end.
- Long values move below labels, never overlap them.

---

## 07. Motion and musical feedback

Motion should feel like a short musical articulation, not a game reward.

| Interaction | Duration | Behaviour |
|---|---:|---|
| Tap | 100ms | 2px compression |
| Chip change | 140ms | Fill and stroke transition |
| Navigation | 200ms | 12px movement and fade |
| Sheet | 260ms | Decelerating rise |
| Correct pitch | 180ms | Small confirmation expansion |
| First welcome | 420ms | Notes settle once, 6px maximum travel |

Use `cubic-bezier(.2,.8,.2,1)` for entry.

- No endlessly bouncing home screen.
- No confetti for playing a single correct note.
- Listening animation must represent real audio or a genuine listening state.
- Tuner needle updates should be smoothed, but not delayed enough to undermine tuning.
- Reduced motion eliminates decorative transforms, animated scrolling and spring effects.
- The metronome still communicates beat position using discrete states and sound.
- Screen-reader announcements of pitch should be throttled and only announce stable state changes.

---

## 08. Explore information architecture

The Explore page begins with **intent**, not with a database taxonomy.

### Page sequence

1. Keşfet + catalogue size
2. Search
3. Find-your-instrument quiz
4. Quick filter chips
5. Hocayla baştan sona
6. Dünyayı dolaş
7. Ailelerine göre
8. Yükselenler
9. Hedefine göre
10. Tüm enstrümanlar — A–Z

All sections belong to a single vertically scrolling route. Shelves may scroll horizontally inside it. The HTML frame contains the lower sections below the fold.

### Quick filters

| Chip | Data condition |
|---|---|
| Tam okul | `layer === 'full'` |
| Kolay başlangıç | `difficulty === 'easy'` |
| Uygun bütçe | `budget === 'low'` |
| Sessiz çalışma | `quiet === true` |
| Yükselen | `tags.includes('rising')` |

Selecting a chip reveals the result count and filtered results directly underneath. Keep the chip row, search field and active filter state visible. Clearing all restores the editorial shelves and their scroll positions.

### Regions

Display as two-row horizontal tiles. Each has a unique combination of instrument pictogram, abstract rhythm pattern and colour.

1. Anadolu ve Kafkasya
2. Arap dünyası ve Kuzey Afrika
3. İran ve Orta Asya
4. Güney Asya
5. Çin
6. Japonya ve Kore
7. Güneydoğu Asya
8. Avrupa
9. Latin Amerika ve Karayipler
10. Afrika
11. Kuzey Amerika ve Okyanusya

Do not use national flags, border maps, costume stereotypes or invented cultural symbols. The common visual vocabulary is musical: strings, intervals, repetition, beating circles and resonant curves.

### Families

Three columns at reference size. Each tile contains a pictogram, wrapping family label and count. Use two columns for large text or particularly long translations.

Use the long canonical family name on the collection screen. Shorten tile labels editorially where appropriate, e.g. `Tahtalar ve flütler`, without changing the underlying category.

Counts come from the catalogue, not translation files. The sample counts in the HTML are layout fixtures because the complete catalogue distribution was not supplied.

### Goals

- Şarkılara eşlik
- Grup ve sahne
- Klasik müzik
- Halk ve gelenek
- Caz ve doğaçlama
- Rahatlamak için
- Ritim tutmak

Use a two-column grid with a quiet coloured field and one small pictogram. Goal collections can intersect any region or family.

### Music systems

Available in the filter sheet:

- Batı (12 eşit ses)
- Makam
- Raga
- Doğu Asya pentatoniği
- Gamelan
- Ritim

### Filter sheet

Show the current result count in the bottom confirmation action: `18 enstrümanı göster`.

Order: learning layer, family, region, music system, difficulty, budget, quiet practice, portability.

Selections within a dimension are OR; dimensions combine with AND.

Allow `Temizle` without resetting a collection's base category. Display an empty state with the names of conflicting filters rather than a blank screen.

### Search

- Search localized names, native names, aliases, countries, regions and family names.
- Normalize Turkish dotted/dotless I correctly.
- Match `saz` to `Bağlama`, `ud` to `Oud`, etc.
- Use locale-aware sorting.
- Rank exact name, alias, prefix, then metadata.
- Search all 130 regardless of the availability of lessons.
- No fabricated popularity scores or trend percentages.

### Collections

Each has a coloured visual header, concise descriptive sentence, active metadata chips, sort selector and result cards.

Default sorting can prioritize full schools, followed by local relevance and name. Offer A–Z, easy first and full schools first.

---

## 09. Onboarding and consent

Flow:

`Welcome → Age & privacy → Instrument choice → Instrument page / Quiz / Explore`

### Welcome

Language defaults to supported phone locale. An unsupported locale falls back to English. A manual language choice overrides the device until changed again.

The language sheet lists languages in their own names. The first screen never requires camera or microphone permissions.

### Age and privacy

Use the same warm-white canvas with a small lime illustration, a 32px heading and short, separate explanations.

Suggested Turkish copy:

> **Başlamadan önce**  
> Müzik Hocam 13 yaş ve üzeri içindir. Alıştırma kayıtların bu telefonda kalır. Canlı hocayı kullanmak istersen ses ve kamera erişimi için daha sonra ayrıca izin isteyeceğiz.

Include accessible privacy and terms links and an explicit age confirmation:

`13 yaşındayım veya daha büyüğüm`

Do not preselect it. Apply any additional market-specific consent requirements separately.

### Instrument choice

Six illustrated tiles, not a long list of radio rows.

Tap a tile to enter its instrument page. There is no redundant second confirmation. The quiz and full-catalogue routes remain visually distinct.

### Quiz

Six single-question screens. Use one explicit `Devam et` action so selecting an option does not cause an unexpected context change.

Question 3 covers musical gestures. Include a neutral `Emin değilim` route. The final ranking must be based on actual selected goals, budget, quiet practice, portability and learning preferences.

Match explanations use real matching attributes. Do not display invented precision such as “97% compatible.”

---

## 10. Practice, lessons and tools

### Home

Priority order:

1. Resume the current lesson.
2. Enter the live teacher.
3. Understand daily progress.
4. Choose another lesson.
5. Open a practice tool.

Streak and goal data are local. A missed day should not trigger shaming language or force a goal-setting interaction.

The six-lesson path should not present fictional future courses as available. The HTML uses representative lesson titles for unspecified steps; production renders the course data directly.

### Lesson

The instructional centre is a light, dedicated music panel. A static diagram has higher priority than scores, decorative elements or a character.

For Em:

- Six strings from low E to high E, left to right.
- Open strings 6, 3, 2 and 1.
- Fingers 2 and 3 on the A and D strings, second fret.
- Fingering numbers and string numbers are separate visual layers.
- The example indicates five strings measured with one muted string; it does not imply Em should only be played on five strings.

Show one actionable correction. For instance:

> 5 telden 4’ü temiz; 3. tel boğuk.  
> Yüzük parmağını biraz dik tutup tekrar çal.

A user can ask the teacher without losing the exercise.

### Tuner

The tuner uses a horizontal pitch ruler rather than the rejected semicircular dial.

- Large localized note.
- Signed cents.
- Clearly labelled flat and sharp ends.
- A strong centre target.
- Stable pitch feedback with words as well as colour.
- Six 44px minimum string selection targets; wrap when necessary.
- Automatic detection is a separate toggle.
- Never flip the physical tuning scale in RTL.

For an overly low pitch, `Teli biraz sık`. For high pitch, `Teli biraz gevşet`.

The default guitar reference is A4 = 440 Hz. Instrument-specific tuning choices are not hidden behind a subscription.

---

## 11. Live teacher

The camera is the only intentionally full-bleed environment besides the welcome brand field.

It is not a dark-mode screen. It is a camera image with independently legible controls.

### Visual hierarchy

1. Remaining minutes.
2. Actual current state.
3. Camera image and posture.
4. Teacher captions.
5. End call.

Use opaque or near-opaque backing under all text. Do not rely on blur or shadows to rescue white text over a camera image.

States:

- `Bağlanıyor…`
- `Seni dinliyorum`
- `Hoca konuşuyor`
- `Sıra sende: 4 vuruş say`
- `Bağlantı kesildi`

The current state is both written and illustrated. A waveform alone is insufficient.

### First-use consent

Use an explicit sheet before requesting OS permissions:

> **Canlı hocayla tanış**  
> Canlı hocan bir yapay zekâdır. Konuşmanı duyar, telefonun nota ve ritim ölçümlerini alır. Duruşunu ve ellerini değerlendirmek için ön kameradan birkaç saniyede bir görüntü gönderilir.

Follow this with the actual service's verified retention and processing disclosure. Do not claim that data is never stored without confirming the complete processing pipeline.

Show available minutes and the applicable charging rule before connection.

Primary: `İzin ver ve başla`  
Secondary: `Şimdilik vazgeç`

Rejecting permission must not remove access to free catalogue content. If microphone permission is refused, clearly explain which on-device listening functions are unavailable.

Do not bill connection failures or imply that free phone listening consumes AI minutes.

---

## 12. Subscription and monetization

The paywall sells **live-teacher time**, not access to music education generally.

The user should understand that ordinary lessons and tools remain free.

### Plan data

| Plan | Turkey | US |
|---|---|---|
| Hoca monthly | 349,99 TL / ay · 45 dk | $12.99 / month · 60 min |
| Usta monthly | 499,99 TL / ay · 65 dk | $19.99 / month · 150 min |
| Hoca yearly | 2.999,99 TL / yıl · her ay 45 dk | $99.99 / year · 60 min each month |

Annual comparison:

- Turkey: 4.199,88 TL monthly-equivalent annual cost, **1.199,89 TL saved**.
- US: $155.88 monthly-equivalent annual cost, **$55.89 saved**.

Calculate comparisons from the same storefront's current equivalent offerings. Do not calculate from rounded monthly equivalents. Hide savings when no trustworthy comparison is available.

### Layout

- Dismiss button immediately accessible.
- Heading and short value proposition.
- Three plan radios.
- Yearly billing amount and period displayed together, at least as prominently as any monthly equivalent.
- Purchase CTA explicitly repeats the selected price and billing period.
- Auto-renew disclosure directly associated with subscription purchase.
- Minute packs under a separate, non-subscription heading.
- Restore, Terms of Use and Privacy Policy reachable without initiating a purchase.

The mockup selects Hoca monthly to avoid defaulting to a larger commitment.

### Extra minutes

10 and 30 minutes, one-time purchase, no expiry.

Minute-pack prices were not provided. The visual mockup therefore uses a price-view action rather than inventing prices. In production, display the localized RevenueCat package price on the pack itself whenever available.

The confirmation sheet must repeat the amount, price, one-time purchase status and lack of expiry.

### Store and entitlement behaviour

- Use the package price strings and subscription periods supplied by the store.
- Minute entitlements come from storefront/product configuration, not display language.
- Opening the paywall is not a purchase.
- A failed price request shows retry, not a zero price.
- Purchase pending, cancelled, successful and already-owned states are distinct.
- Provide subscription management through the relevant store.
- Restore Purchases must actually invoke restore and report its result.
- Do not promise that consumable packs can be recovered by the store's standard restore operation. Non-expiring balances require a reliable entitlement ledger and a recovery design compatible with the no-sign-in product.
- Explain what happens to local progress and purchases when a device changes or local storage is removed.
- Use real, public, localized legal URLs in the production app and store metadata.

Always show renewal and cancellation text appropriate to the relevant store and market. Do not claim “free trial” when referring to the one-time ten-minute allowance.

---

## 13. Instrument illustration art direction

### Style: cut-paper concert posters

The six existing SVG instruments in the HTML are deliberate final-quality placeholders. Each features a recognisable silhouette, a dark pine keyline, simplified construction details, a playful angle and a contrasting colour field.

For the full 130-instrument set, move toward consistently rendered two-and-a-half-dimensional illustrations while preserving the same layout.

### Image generation prompt template

```text
Create one isolated editorial illustration of a [INSTRUMENT NAME],
specifically the [REGIONAL VARIANT / CONSTRUCTION TYPE] used in
[REGION OR MUSICAL TRADITION].

Depict the correct body geometry, neck length, bridge, tuning pegs,
string count, keys, playing surfaces and other identifying details:
[VERIFIED ORGANOLOGICAL DETAILS].

Visual direction: contemporary cut-paper concert poster meets a carefully
crafted wooden toy. Bold, clean silhouette, softly dimensional matte
surfaces, confident rounded edges, broad colour shapes, restrained
material texture. A thin deep-pine #102E28 outer keyline and a few
precise internal construction lines. Warm natural wood with selective
marigold #FFDA57, apricot #FF987F and warm-white #FFFEF9 accents.

Single object only. Front three-quarter view, nearly orthographic.
Long axis tilted 25–32 degrees clockwise where appropriate.
For keyboards and horizontal percussion, approximately 12 degrees.
Soft diffuse light from the upper left, very subtle contact shading
within the object, no ground shadow.

Keep all instrument parts visible, including the ends of the neck,
bow, tubing, decorative resonators or drum body. The object occupies
78–84 percent of a square canvas with generous transparent margins.

Transparent background. No text, no letters, no labels, no logo,
no human, no hands, no stage, no room, no floating musical symbols,
no border, no frame, no background shape, no watermark.

The instrument must be culturally and mechanically accurate rather
than a generic Western substitute. Simplify surface decoration before
simplifying the construction.
```

### Production rules

1. Supply one verified reference per variant before generation.
2. Use a locked style reference, camera recipe, lighting and palette.
3. Validate construction with someone who knows that instrument.
4. Reject images with impossible frets, duplicate necks or incorrect instrument families.
5. Produce 1536 × 1536 transparent master assets.
6. Export 256, 512 and 768px variants in WebP/AVIF with alpha and suitable fallbacks.
7. Keep the family colour outside the image, controlled by CSS.
8. Add sparks or motion marks in SVG, not in the generated asset.
9. Fit by optical bounds rather than the raw file rectangle.
10. Preserve the family-pictogram placeholder while loading and on failure.

Suggested data fields:

```text
artKey, artAlt, objectScale, objectRotation,
objectOffsetX, objectOffsetY, familyToken
```

Only the six full-school instruments require bespoke art at initial launch. The family-pictogram system is a complete presentation for the remaining catalogue until generation is finished.

---

## 14. Iconography, app icon and splash

All control and family icons use:

- 24 × 24 viewBox
- 1.85px stroke
- Round caps and joins
- `currentColor`
- 20px optical content area
- No icon font

Complete path data is embedded in the SVG definitions at the beginning of `ekranlar.html`.

The large instrument art uses a separate 120 × 120 coordinate system.

### App icon

`simge.svg` contains the full-bleed lime background and the pine Response symbol.

- 1024 × 1024
- No baked rounded corners
- No typography
- No gradient
- No country-specific imagery
- No thin secondary illustration
- Export the store master as opaque RGB

For Android adaptive icon export, treat the lime background and symbol as separate layers and check the platform safe-zone mask.

### Splash

A solid electric pear surface. Centre `isaret.svg` at 116–132 CSS pixels.

No English or Turkish text on the platform launch screen. The welcome screen introduces the localized wordmark.

During ordinary launches, transition directly from the symbol to the home lesson card; avoid an artificial loading delay.

---

## 15. Localization and accessibility implementation

- Use logical padding, margins, alignment and positioning.
- Set document `lang` and `dir` at language change.
- Mirror navigational arrows in RTL, not musical diagrams, play icons, the brand symbol or physical tuning scales.
- Use `bdi` or `dir="ltr"` for notes, prices where required, Western chord symbols and measurement arrays.
- Allow two-line card names, button labels and translated settings controls.
- Use flexible grid tracks with `minmax(0,1fr)`.
- Store localized copy separately from instrument metadata.
- Use `Intl.NumberFormat`, `Intl.PluralRules` and `Intl.Collator`.
- Test with 130% and 200% text scaling.
- At large accessibility text sizes, change dense grids to lists and allow frames to scroll.
- No essential action should depend on horizontal swiping alone.
- Announce corrections politely, not on every audio frame.
- All actionable elements have minimum 44 × 44px target boxes.
- The prototype frames are visual specifications, not a substitute for functional keyboard, screen-reader, permission and purchase testing.

---

## 16. Turkish and English microcopy

| Screen | Turkish | English |
|---|---|---|
| 01 Welcome | Sen çal. Ben dinlerim. | You play. I’ll listen. |
|  | Başla | Get started |
|  | Canlı hocayla ilk 10 dakika ücretsiz. | Your first 10 minutes with the live teacher are free. |
| 02 Choose | Ne çalmak istiyorsun? | What would you like to play? |
|  | Bana uygun olanı bul | Find my instrument |
|  | Dünyanın 130 enstrümanına bak | Explore all 130 instruments |
| 03 Quiz | Ellerinle ne yapmayı seversin? | How do you like to make music? |
|  | Devam et | Continue |
|  | Emin değilim | I’m not sure |
| 04 Result | İlk önerim: Ukulele | My first pick: Ukulele |
|  | Bununla başla | Start with this one |
| 05 Practice | Merhaba! | Hello! |
|  | Kaldığın yerden devam | Pick up where you left off |
|  | Devam et | Continue |
| 06 Explore | Keşfet | Explore |
|  | Sana uygun enstrümanı bul | Find your instrument |
|  | Hocayla baştan sona | Learn with your teacher |
| 07 Collection | Anadolu ve Kafkasya | Anatolia & the Caucasus |
|  | Filtrele | Filter |
|  | Sırala | Sort |
| 08 Instrument | Bağlama | Bağlama |
|  | Canlı hocayla başla | Start with your live teacher |
| 09 Lesson | İlk akor: Mi minör | First chord: E minor |
|  | Tekrar çal | Try again |
|  | Canlı hocaya sor | Ask your live teacher |
| 10 Teacher | Seni dinliyorum | I’m listening |
|  | Hoca konuşuyor | Your teacher is speaking |
|  | Görüşmeyi bitir | End session |
| 11 Tuner | Akort | Tuner |
|  | Teli biraz sık | Tighten the string slightly |
|  | Tam akort | In tune |
| 12 Subscription | Canlı hocanla daha çok çal | Play more with your live teacher |
|  | Abone ol | Subscribe |
|  | Satın alımları geri yükle | Restore purchases |
| 13 Account | Hesap | Account |
|  | Görünüm · Açık / Koyu | Appearance · Light / Dark |
|  | Planları gör | View plans |
| 14 Dark practice | Bugünkü hedefin | Today’s goal |
|  | 4 gündür üst üste | 4-day streak |

---
