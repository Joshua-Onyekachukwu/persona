# Design system

The landing design came from the `analytics-reporting` Next.js template. This document records what was kept, what changed and what is off limits.

## Source of truth

- Tokens: `src/styles/variables.css` (Tailwind v4 `@theme`).
- Utilities: `src/styles/common.css`, `button.css`, `badge.css`, `typography.css`.
- Components: `src/components/ui`, `src/components/shared`.

## Type

Inter Tight, weights 100 to 900, loaded with `next/font`.

| Token | Size | Line height |
| --- | --- | --- |
| `text-heading-1` | 4.25rem | 110% |
| `text-heading-2` | 3.25rem | 120% |
| `text-heading-3` | 2.5rem | 120% |
| `text-heading-4` | 2rem | 130% |
| `text-heading-5` | 1.5rem | 140% |
| `text-heading-6` | 1.25rem | 140% |
| `text-tagline-1` | 1rem | 150% |
| `text-tagline-2` | 0.875rem | 150% |
| `text-tagline-3` | 0.75rem | 150% |

Headings use normal weight, tight tracking and a short line. Body copy stays under 70 characters per line.

## Colour

| Role | Token | Value |
| --- | --- | --- |
| Brand | `primary-500` | `#864FFE` |
| Brand ramp | `primary-50` to `primary-800` | `#F4F2FE` to `#5A19BE` |
| Ink | `secondary` | `#1A1A1C` |
| Paper | `accent` | `#FCFCFC` |
| Light surfaces | `background-1` to `background-4` | `#FCFCFD` to `#F0F2F6` |
| Dark surfaces | `background-5` to `background-9` | `#13171E` to `#1F252F` |
| Borders | `stroke-1` to `stroke-8` | `#DFE4EB` to `#303B49` |
| Accents | `ns-yellow`, `ns-green`, `ns-red`, `ns-cyan` | `#F9EB57`, `#C6F56F`, `#FFB9A2`, `#83E7EE` |

Rules:

- `primary-500` is for action and focus. Do not use it for long body text.
- Pastel accents signal state: green for done, yellow for waiting, red for failure, cyan for information.
- Dark mode swaps surfaces, not the brand colour. Use the `.dark` variant on the container.

## Buttons

Pill shape, 999px radius, one arrow that slides on hover, a small scale on press.

| Class | Use |
| --- | --- |
| `btn btn-primary` | Main action |
| `btn btn-white` | Secondary on light surfaces |
| `btn-transparent` | Secondary on dark surfaces |
| `btn-sm`, `btn-md`, `btn-lg`, `btn-xl` | Size |

Every button has a hover state. The arrow moves from centre to top right; a second arrow enters from the bottom left.

## Badge

Small pill, `badge` plus a colour utility: `badge-green`, `badge-yellow`, `badge-cyan`, `badge-gray`. Sentence case, one to four words.

## Surfaces

- Cards: `rounded-[20px]`, light `bg-background-2/3`, dark `bg-background-5/6`.
- Outer frames: `rounded-4xl`.
- Shadow ramp: `shadow-1` to `shadow-15`. Use the lowest shadow that separates the layer.
- Borders: one pixel, `stroke-2` light and `stroke-6` dark.

## Motion

- Reveal on scroll: `RevealAnimation` adds `reveal` and `data-reveal` to its child. `RevealRuntime` in the root layout arms the elements below the fold and adds `is-visible` through one shared IntersectionObserver. CSS does the fade and the 38px rise in 0.7s.
- Landing section flow: `LandingMotion` on the landing page runs GSAP ScrollTrigger on every `[data-flow]` element. Modes: `up`, `left`, `right`, `scale`, `grow` (bars), `line` (progress lines) and `parallax`. `data-flow-delay` sets the stagger in seconds. The hidden start state is set only in the browser, so the copy stays readable without JavaScript. `prefers-reduced-motion` skips the runtime. Under 768px each item gets a short rise only, with no blur and no side slide.
- Why not GSAP: the old wrapper set inline styles before hydration and React 19 reported a mismatch. The current version renders the same markup on the server and the client, and the content is readable without JavaScript.
- Hover flow: `card-flow` moves a card up 6px and raises its shadow over 500ms.
- Smooth scroll: Lenis, 1.1s, with `scroll-mt-28` on anchor targets.
- `prefers-reduced-motion`: `RevealRuntime` does nothing and the CSS turns the transition off.

## FAQ and hero artwork

The FAQ artwork sits in a portrait frame: `aspect-[3/4]`, 340px wide on desktop, 380px on small screens, inside a 1040px centred row with the questions. The image fills the frame with `object-cover` and a 20px inner radius. Same tokens and gradient as before; only the frame and the row changed.

The hero artwork (`public/images/persona/hero-art.jpg`) is an abstract image with glass shapes in the brand palette and no text. It fills a wide `aspect-[185/100]` frame inside a purple-to-cyan gradient border at 1120px max width. It has a soft scroll parallax.

## Platform marks

X and LinkedIn logos are real vector files in `public/images/logos/`, drawn on their brand colours, and rendered with `next/image` (`unoptimized`). No letter placeholders.

## Copy rules

- Write in the present tense, as a product that exists. Avoid "will", "soon" and "in development".
- No waitlist, no "follow the build", no roadmap promises in customer-facing copy.
- Say what is open and what is not. "Handed to you" is a feature, not a gap.
- No invented numbers. A count is a product rule or a measured fact.

## Fixed defects

| Defect | Fix |
| --- | --- |
| Font variable mismatch (`--font-interTight` vs `--font-inter-tight`) | Font loader now sets `--font-inter-tight` |
| Gradients declared as `--color-gradient-*` so `bg-gradient-*` does not resolve | Use `bg-linear-*` or an inline gradient |
| Template demo widget in the root layout | Removed |
| Template branding, fake stats, team and testimonial blocks | Removed from the landing page |
| `next-themes` script tag broke React 19 hydration | Replaced with a local `ThemeProvider` |
| Show/hide theme toggle differed between server and client | Toggle renders after mount and waits for its theme |

## Rules for new pages

1. Reuse a token. No raw hex in a component.
2. Compose from the existing primitives before adding a new one.
3. Keep one primary button per section.
4. Dark mode is required for every new section.
5. No stock photos of people. Use product UI, diagrams or abstract art.
