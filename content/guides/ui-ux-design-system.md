# Atlas UI and UX Design System Contract

Status: canonical

Revision: 2026.10

Visual reference: `/blog/style-guide/`

Rules index: `/content/guides/README.md`

Read this document before changing layout, navigation, typography, color, interaction, or reusable components.

## Product character

The site is an engineering/editorial portfolio, technical blog, and working R&D notebook. It must feel like documentation built by a technical artist, not a generic product landing page.

Required direction:

- beige dotted-paper workspace;
- JetBrains Mono for technical interface and article content;
- compact editorial rhythm with visible document hierarchy;
- terminal and commander-inspired interface details;
- square geometry, one-pixel rules, restrained dither shadows;
- images, diagrams, video, and code used as technical evidence;
- projects, tools, notes, specialization, About, and Contacts remain easy to reach.

Avoid marketing hero patterns, oversized slogans, decorative gradients, glass cards, pill-button overload, excessive motion, and empty visual spectacle.

## Information architecture

The global navigation order is consistent on every page:

1. Projects
2. Notes
3. Tools
4. Online Tools — browser applications
5. Blog
6. About
7. Contacts

The primary item is always `Projects`, never `Active Projects`.

Index pages share the same left navigation:

1. Projects
2. Tools and assets
3. Blog — Breakdowns and lessons

Page-specific filters appear below that shared navigation. An individual article or project adds contextual contents and adjacent-record navigation without replacing the global menu.

Every screen must answer three questions without backtracking:

- Where am I?
- What is this record about?
- Where can I go next?

## Layout system

- Use the shared site shell and canonical content widths.
- Maintain a clear left rail, central document, and optional metadata rail on wide screens.
- Collapse rails deliberately on smaller screens; do not simply squeeze them.
- Keep the main reading column visually dominant.
- Use the spacing rhythm `4 / 8 / 12 / 16 / 22 / 32 / 56` pixels.
- Major sections use a numbered document label, title, optional quiet status, and one-pixel divider.
- End completed H2 blocks with the canonical section break only when the boundary helps scanning.
- End a complete technical record once with the EOF divider.

The dotted background remains visible around the document. Content surfaces may reduce the dots to approximately five-percent visual strength, but must not remove the site-wide paper field.

## Typography

- JetBrains Mono is the canonical technical UI and article face.
- Use the configured serif only for an intentional editorial role; never allow it to appear accidentally through missing font inheritance.
- One `h1` names the document.
- `h2` defines major sections; `h3` and `h4` provide sequential substructure.
- Navigation, both rails and Commander commands use 12 px. Rail block headings use 11 px uppercase. Tags, captions and footer metadata use at least 10 px. Body text uses 14 px with a 1.6 line-height.
- Desktop rail widths are 220 px left and 200 px right. Reduce columns or wrap navigation before reducing font size.
- Do not imitate hierarchy with arbitrary font-size changes when a semantic heading or component exists.
- Avoid all-uppercase paragraphs. Uppercase is reserved for short system labels, states, and metadata.

### Sidebar responsibilities

- Home: section contents and four contact links on the left; stack and working tags on the right. Product shelves and tool carousels belong in the main document.
- Indexes: global sections and functional type filters on the left; series or groups with record counts on the right, without repeating individual cards.
- Projects: document outline on the left; client, status, engine, role and available record facts on the right. Awards are a compact factual line.
- Articles: global navigation followed by the heading outline on the left; record facts, tags and one to three read-next links on the right.
- Guides: guide contents on the left; document type, revision and canonical rule links on the right.
- Online tools: local tool directory on the left; processing facts, limits and secondary links on the right.

## Color

- Paper and ink are the dominant colors.
- `--atlas-accent` (`#0000AA`) identifies selected navigation, focus, and primary interaction.
- Navigation follows the approved Grok interaction prototype: ink `#0A0A0A`, blue `#0000AA`, hover surface blue at 6%, selected surface blue at 8%. Teal is not the navigation hover color.
- `--atlas-crit` (`#8B0000`) is limited to errors, risks, and critical warnings.
- Green indicates confirmed success; amber indicates caution.
- No gradients.
- Color must not be the only way to communicate state.

## Borders, shadows, and surfaces

- Use square corners unless a native control requires otherwise.
- Use one-pixel rules and restrained contrast.
- Dither shadow belongs behind a button or Commander-style interaction. It must never paint over the button face or text.
- Hover may shift the control and reveal the shadow, but must not cause layout movement around the component.
- Avoid nested borders that produce unexplained double or short lines.
- Do not add decorative `border-top` rules to facts, contacts, or two-column layouts when row separators already provide structure.

## Links and actions

- Every light navigation surface uses `--atlas-nav-ink` at rest and blue `--atlas-nav-hover` on `--atlas-nav-hover-bg` for hover/focus. Selected destinations use `--atlas-nav-active-bg`, a persistent marker, and `aria-current` where applicable. Do not underline block navigation.
- The dark Commander footer is a deliberate variant: `#161616` resting face, `#2A2A2A` hover, `#1A1A1A` pressed, white text and `#7DD3FC` key/scan-line accent. Its 1px underline expands to 70% in 180ms; it is not a text underline or dither shadow.
- Primary actions use `#0000AA`, `#0000CC` hover and `#000088` pressed. Quiet actions keep a light face, blue text and 6% blue hover tint. Preserve the existing dither wrapper; never paint a pattern over the face.
- Navigation color transitions take 150ms; Commander colors take 120ms and press movement 80ms. Respect reduced motion without forced declarations. Keep keyboard focus visible. Geometry remains square.
- Inline text links use an underline or another clear textual affordance.
- Bracket links such as `[github]` do not also need an underline in their resting state.
- Repeated destination actions use the quiet white button with black outline, lowercase label, dither shadow, and right-aligned arrow.
- Use one list/index action per section. Remove duplicate links that lead to the same destination.
- Filled blue is reserved for the primary action in a local decision context, such as a download.
- Standard buttons share a 32 px minimum height, 12 px labels, centered content and consistent padding. The primary and quiet variants have identical face geometry.
- Range inputs use the shared `.atlas-sp-slider-wrap` and `.atlas-sp-slider` engineering scale from the Style Guide.
- Buttons must use real `<a>` links for navigation and `<button>` for actions.
- Focus states must remain visible for keyboard users.

## Content presentation

- Selected Projects, Tools and Assets, and Blog records follow a shared hierarchy.
- Show no more than four image-led highlights in a section; continue with compact text records when more items are needed.
- Recent lists should be dense and readable, not card-heavy.
- Technical images use `object-fit: contain`; do not crop evidence.
- Demo reel video uses a deliberate wide frame rather than an incidental square thumbnail.
- VFX flipbooks are square loop studies with controlled playback, posters, captions, and stable grid sizing.
- Tables are for exact comparable values; diagrams are for topology, ownership, process, and spatial relationships.

### Homepage profile components

- `Technical specialization` uses one compact two-column definition grid. Each cell contains a system name, one concise capability sentence, and quiet tag controls.
- Specialization tags use the shared border, paper, ink-muted, and accent tokens; they are filters or destinations, not primary actions.
- The professional record is a single compact strip for role, experience, and location. It must not repeat facts already shown in Contacts.
- The CV download is the only filled blue primary action in that profile context and must use `.atlas-btn-shadow > .atlas-btn` from the shared framework.
- Contacts use one bordered panel: a brief invitation followed by email, Telegram, and LinkedIn. Do not repeat location, GitHub, YouTube, CV, or biography there when those already appear elsewhere.

## Motion and interaction

- Motion must communicate state or reveal evidence.
- Respect `prefers-reduced-motion`.
- Do not use rapid floating, bouncing, or idle character animation.
- Video loops start only under the component's playback policy and remain controllable.
- Sliders and carousels require working previous/next controls, keyboard access, an announced position, and a non-JavaScript fallback.
- Hover behavior must never reduce text contrast or hide information.
- Do not depend on hover for essential content because touch users do not have hover.

## Responsive behavior

- Validate at desktop, narrow laptop/tablet, and mobile widths.
- Keep tap targets usable and navigation readable.
- Stack metadata facts as label, value, divider on narrow layouts.
- Prevent code, tables, long URLs, and media from expanding the viewport.
- Allow tables and code to scroll within their own frame when necessary.
- Preserve captions and media aspect ratio at every width.

## Accessibility

- Use semantic landmarks: `header`, `nav`, `main`, `article`, `aside`, and `footer`.
- Provide one logical heading hierarchy and a meaningful page title.
- Every meaningful image needs descriptive alt text; decorative images use empty alt text.
- Captions explain what the reader should inspect, not merely the file name.
- Controls require accessible names and visible keyboard focus.
- Do not create keyboard traps in dialogs, sliders, media, or command interfaces.
- Keep text and interactive contrast sufficient in normal, hover, active, and disabled states.
- Use native HTML before adding ARIA.

## CSS contract

- `lab/atlas-ui/tokens.css`, `shell.css`, and `components.css` own the approved canonical tokens, shell, and component faces used by the production renderer and lab catalogue.
- `/styles/atlas.css` and `/styles/framework/` serve existing compatibility and specialized style entry points. Use them only for their documented consumers; they do not replace canonical lab component owners.
- Components consume their canonical tokens rather than introducing near-duplicate colors and spacing.
- Do not duplicate component CSS inside article HTML.
- Do not use forced declarations. Resolve cascade problems through module order, component scope, and modifier/state classes.
- Do not use inline styles for reusable behavior.
- Increase the relevant cache version when published CSS or JavaScript changes.
- Diagnose the target page's active styles and correct the canonical owner, scope, order, token, or documented modifier. Do not patch generated HTML or add a one-off override to disguise a shared ownership problem.
- `scripts/css-contract.test.cjs` currently checks the `styles/` tree; `lab/atlas-ui/contract.test.cjs` checks selected canonical component/fixture contracts. These checks do not establish exhaustive coverage of every active lab stylesheet or authored inline declaration.

## UI/UX review gate

- [ ] The page uses the shared global navigation and site shell.
- [ ] The current location and next destinations are obvious.
- [ ] Visual hierarchy matches the rendered Style Guide.
- [ ] No marketing-landing-page patterns, gradients, or accidental serif text appear.
- [ ] Buttons, links, hover, focus, and dither shadows follow canonical states.
- [ ] Images and videos preserve technical evidence without crop.
- [ ] Desktop, tablet, mobile, keyboard, and reduced-motion behavior are checked.
- [ ] No unexplained duplicate borders, destination buttons, or page-specific component forks remain.
- [ ] CSS uses canonical modules and contains no forced declarations.
- [ ] Compare the affected page before and after at relevant fixed widths (320, 390, 768, 1024, and 1440 CSS px as applicable); inspect actual breakpoint transitions and realistic content.
- [ ] Classify findings as blocker, major, minor, or preference and state affected pages/components and observed evidence. Separate observed defects from hypotheses and subjective preference.
- [ ] Measure performance claims against an observed baseline. If a browser, screenshot, test, keyboard, or accessibility check was unavailable, mark it `NOT RUN` rather than implying it passed.
