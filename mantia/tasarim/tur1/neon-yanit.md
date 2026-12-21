# Gemini 4 Neon eleştirisi (tasarım turu 1, 21 Ara 2026)

İstek: 31 "sonra" ekranı (23 gece, 8 gündüz) ve simge önizlemesi, commit 00aef91. İlk istek (batch-1797830219) düşünmeye
16.000 jetonun 15.587'sini harcayıp yarıda kesildi; ondan yalnız şu ek madde alındı: canlı ekranda altyazı kutusu ve alt
sayfa birlikte ekranın büyük kısmını kaplıyor, fincanın alt kenarını örtüyor. Aşağıdaki yanıt ikinci istekten
(batch-1797830903, düşünme düzeyi düşük). Ölçümle denetlenmiş hâli ve yapılanlar: OKU.md'deki tasarım turu notu.

1. VERDICT
The candlelit observatory restyle is cohesive, warm, and genuinely distinctive—Fraunces and Figtree pair effortlessly, the brass-on-ink and paper-on-ink palettes feel editorial rather than generic mysticism, and the app icon scales cleanly. The main gaps are functional hierarchy and layout polish on a few key flows: the paywall hides its price and CTA below the fold, the live cooling state duplicates its timer over the camera feed, and a handful of cards have alignment or clipping glitches. Fix these targeted layout issues and the visual system is ready to ship.

2. ISSUES
- [high] abonelik, gunduz-abonelik > paywall layout: No pricing or subscribe button is visible above the fold because the hero, feature list, and comparison table push the purchase action off-screen. Fix: `position: sticky; bottom: 0; padding: 16px 20px; border-top: 1px solid var(--border);` on `.paywall-footer` and `padding: 16px 20px;` on `.paywall-hero`.
- [high] canli-bekleme > floating "Cup cooling | 02:59" pill: Redundantly duplicates the large `02:59` countdown already shown in the bottom sheet while overlapping the camera ring and crowding the "Bird near the rim" pill. Fix: `display: none;` on `.camera-timer-pill` while the cooling sheet is active.
- [high] canli-altyazi > "Interrupt" button: Giving a stop/cancel action the solid brass primary fill (`#e1bd80`) makes it the strongest visual pull on the screen, inviting accidental taps. Fix: `background: rgba(225, 189, 128, 0.14); color: #e1bd80; border: 1px solid rgba(225, 189, 128, 0.45);` on `.btn-interrupt`.
- [medium] onay > feature list above sticky footer: The third bullet ("Your sky, every day.") is abruptly sliced mid-line by the sticky footer with no scroll cue, reading like a clipping bug. Fix: `height: 220px;` on `.onboarding-hero` and `mask-image: linear-gradient(to bottom, #000 88%, transparent 100%);` on `.onboarding-scroll`.
- [medium] kisi > bottom save button: Unlike `kurulum` and `hazirlik`, the primary save CTA is not pinned and barely peeks at the bottom edge of the viewport. Fix: `position: sticky; bottom: 0; padding: 16px 20px; background: var(--bg);` on `.form-footer`.
- [medium] harita-vedik, gunduz-harita-vedik > Big Three stat cards: "MOON SIGN (RASHI)" and "ASCENDANT (LAGNA)" wrap to two lines while "SUN" stays on one, misaligning the zodiac glyphs and sign names across the row. Fix: `min-height: 2.6em; display: flex; align-items: flex-start;` on `.vedic-card-label`.
- [medium] harita-cin, gunduz-harita-cin > Four Pillars (BaZi) cards: "Yang Water" and "Yang Wood" sit nearly flush against the card borders in the narrow 4-column layout. Fix: `font-size: 12px; letter-spacing: -0.01em;` on `.pillar-element` and `gap: 6px;` on `.pillars-grid`.
- [medium] gokyuzu > star map labels: Several constellation and star labels collide (e.g., "Procyon" / "CANIS MINOR", "Aldebaran" / "TAURUS", "CANIS MAJOR" / "LEPUS"), hurting legibility. Fix: `font-size: 7px; paint-order: stroke; stroke: #101421; stroke-width: 2px;` on `.star-label`.
- [low] uyum-liste > top-right "+" header button: Duplicates the full-width brass "+ Add someone" primary button directly beneath the single list item. Fix: `display: none;` on `.header-add-btn` when the inline CTA is visible.
- [low] hazirlik > "Your question or intention" textarea: The bottom border of the input sits flush against the sticky footer divider with no breathing room. Fix: `padding-bottom: 24px;` on `.prepare-scroll`.
- [low] kisi > "Who are they to you?" chip group: Five pills wrap with "Other" orphaned alone on the second row. Fix: `padding: 10px 14px;` on `.relation-chip` or `display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;` on `.relation-chips`.

3. KEEP
- Night-sky hero cards in the day theme (`gunduz-oku`, `gunduz-bugun`, `gunduz-sen`, `gunduz-abonelik`): Keeping celestial cards dark navy against the warm `#f6f0e5` paper background creates a memorable "window into the sky" motif and anchors both themes together.
- Typography and spacing rhythm: Fraunces for display headings paired with Figtree for UI copy and brass micro-labels gives dense astrological data (charts, numerology, BaZi) an unhurried, bookish clarity.
- Pre-live hardware check (`canli-hazirlik`): Combining live light, mic-level, and camera framing checks into a calm, scannable bottom sheet before minutes start ticking builds immediate trust.
- App icon: The geometric brass sun/moon rising in a cup/observatory bowl reads clearly from full size down to tiny notification badges and translates cleanly to both dark and light surfaces.
