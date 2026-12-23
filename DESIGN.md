# DESIGN

World: **Riso-print zine**. Hana's site is a self-published fan zine printed on a borrowed risograph.

Dial: ENERGY 3 / RHYTHM 3 / MOTION 1.

## Palette (light default)

- Paper: `#F6D8E2` (riso fluorescent pink paper ground)
- Ink: `#1C2A6B` (federal blue, all body and display text)
- Accent: `#FF4D9A` (pink hit, fills and stickers only)
- Card: `#FFF4F7` (paper-white moments: chat cut-outs, command board)
- Accent ink: `#B01358` (small pink text on paper, AA on the pink ground)

Dark theme: ink `#14162B` ground, paper `#F7F1E3` text, same pink accent `#FF6BAE`.

Why: real risograph drums print one translucent ink per pass. Pink paper, federal blue ink and one fluorescent hit is the Riso Zine reference palette, louder and more specific than cream plus blurple. No blue-purple gradients, no glass, no glow.

## Typography

- Display: **Fraunces** (variable soft serif, WONK axis). Reason: warm editorial masthead with a cheeky tilt, closer to a fanzine than a SaaS headline.
- Text: **Instrument Sans**. Reason: quiet humanist sans that stays readable under heavy display type.
- Code (commands only): `ui-monospace` system stack. Reason: commands are literal code tokens, not decoration.

Off-register print: the big display headline carries a 3px pink ink layer behind the navy letters (registration error). Used once per band at most.

## Motifs

- Halftone dot field: pink radial dots on paper or on pink band; reads as riso ink, not a tech grid.
- Die-cut sticker: avatar and status stamp get a white thick border and slight rotation.
- Speech bubbles: chat sample drawn as paper cut-out bubbles with a tail, not a Discord window clone.
- Printed rules: 1.5px navy lines and double rules under masthead; no rounded card soup.

## Composition rules

- Sections vary in shape (RHYTHM 3): asymmetric cover, running margin numbers, contents list, searchable command board, classifieds-style model board, receipt-style install steps, Q&A stack, pink closing band.
- Numbers appear only where sequence matters (install steps) or as real live stats.
- No kicker pill above headings. No identical card grid. No bento. No fake terminal. No fake testimonials or numbers.
- Motion: one authored moment (hero chat bubbles pop in staggered); elsewhere hover/focus only. All motion stops under prefers-reduced-motion.

## Logo / assets

Wordmark only: "Hana" in Fraunces with the bot's real Discord avatar when the API provides it; otherwise a paper monogram. No invented illustrations.
