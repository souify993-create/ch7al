# CH7AL

A Morocco-first, mobile-first PWA for discovering and comparing local prices for everyday goods and services.

## Product direction

- Show local prices in Moroccan dirhams (DH), with location, unit, source, and last-verified time.
- Present everyday goods and services as premium illustrated cards.
- Build for phones first, with responsive desktop support.
- Keep all CH7AL source code, data, credentials, and deployment independent from Cairo Verre and Clean Gate.

## Approved visual direction

The supplied references are the design standard:
- Deep midnight/navy background.
- Emerald green, antique gold, and restrained red neon accents.
- Premium glassmorphism cards with fine Moroccan-inspired ornament.
- Warm lantern-lit Moroccan market atmosphere.
- On card selection, dim and blur the background while enlarging and elevating the selected card. Closing restores the grid.
- Smooth transitions (approximately 300–500 ms), touch and keyboard support, and reduced-motion support.

## Initial categories

Everyday prices: fuel, gold, bread, sardines, butane gas, coffee, tomatoes, and olive oil; plus currency reference and services such as car rental.

All prototype prices must be marked illustrative until verified sources and update rules are implemented.

## Technical direction

- Next.js + TypeScript
- Supabase
- Cloudflare Workers
- Installable responsive PWA

## Principles

- No shared infrastructure with other projects.
- Never represent unverified prices as live or official.
- Persist source, location, unit, and last-verified timestamp for published prices.
- Prioritize accessibility, performance, and mobile usability.
