# UI/UX Enhancement Notes

Client-only changes. The backend and API contracts are untouched.

## New shared pieces
- `client/src/components/ui/`: `Modal` (accessible dialog, portaled to body), `ConfirmDialog`, `StatusBadge`, `Skeleton`, `EmptyState`, `CommandPalette`
- `client/src/components/cases/NewCaseModal.jsx`: single create-case form (was duplicated in Dashboard and Cases)
- `client/src/lib/navigation.js`: single source for sidebar groups and palette pages
- `client/src/hooks/usePendingApprovals.js`: one shared approvals poll (was two)
- `client/src/lib/utils.js`: `formatRelativeTime`, `getInitials`

## Behavior
- Ctrl/⌘+K command palette; topbar search opens it
- Responsive shell: sidebar becomes a drawer below `lg`
- Notifications derived from real pending approvals; read state persists
- Cases: status filters, search, `/` shortcut, confirm-before-delete, `?new=1` opens create form
- Case detail: retry refetches in place; approval dialog shows real errors; polling cleans up on unmount
- Landing: redesigned in a minimal dark editorial style (hero with decision-brief preview, four-step process, agent list, governance principles, closing CTA). Copy describes the real pipeline. Mobile menu included.

## Removed
- Fabricated system notifications ("CRM Synced", model status)
- Hardcoded "Relevance Score: 98%"
- Dashboard fallback confidence of 95% when a case has no value
- Unused confidence values computed in CaseDetail

## Known gaps
- No dark mode yet. Many components hardcode light colors.
- Settings, Memory, Analytics, Knowledge, Agents, and auth pages inherit the new shell but were not individually restyled.

## Dark theme (v3)
- `client/src/index.css`: the design tokens are now a dark, neutral palette. A "Dark theme layer" at the end of the file remaps the light Tailwind utilities still used on some pages (`bg-white`, `text-slate-*`, `hover:bg-gray-50`, indigo accents, and so on). New code should use semantic tokens (`bg-card`, `text-foreground`, `border-border`).
- Sign in and sign up use a shared `components/auth/AuthShell.jsx`, matching the landing page. Auth logic is unchanged.
- Analytics charts use neutral grays, and their tooltips are dark.
- Dashboard cards truncate and wrap correctly on narrow screens.
- Follow-up: migrate the remaining hardcoded palette classes to tokens, then delete the remap layer.

## Landing interactions and polish (v4)
- Hero: pointer- and touch-reactive dot field (`components/landing/InteractiveField.jsx`). A soft halo follows the cursor, nearby dots brighten and lean away, and taps send an expanding ring. It draws a static field when reduced motion is requested.
- Cards: pointer-following spotlight on the decision brief and process steps (`.spotlight` in `index.css`, `lib/spotlight.js`). Hidden on touch devices.
- Buttons: press feedback (`active:scale`).
- Sidebar: logo tile removed; the wordmark stays.
- Memory: values use high-contrast text, the sync button uses the primary tokens, and KPI accents are neutral.
- Theme layer: `-950` text and `-500` accent borders remapped to neutral tones.

## Landing copy hybrid (v5)
- Headline and sections use the original product copy (Features, Multi-Agent RAG, Decision Risk), with the minimal dark layout. Nav anchors (#features, #orchestration, #security) match the original page.
- The hero no longer leads with the "customer call" framing. Call-related lines are kept in the RAG and risk sections.
- Vector store counts and risk meters use the original figures.
- Interactions from v4 (pointer/touch field, spotlight cards, press feedback) are kept.

## Light theme (v6, optional)
- Dark is the default. Light is optional and saved per browser (`conclude.theme` in localStorage). The theme is applied before first paint.
- Switch with the sun/moon button in the landing header, the auth pages, and the app topbar, or with the Appearance card in Settings.
- Tokens: `:root` holds the dark palette, and `:root[data-theme="light"]` holds the light palette.
- The dark-only remap layer and neutral accents are scoped to dark mode, so in light mode the standard light Tailwind classes apply.
- Landing, auth, dot field, spotlight, and analytics tooltips read theme tokens.
- Follow-up: the remaining app pages still use some hardcoded palette classes. They look correct in light mode, but moving them to tokens is the next cleanup step.
