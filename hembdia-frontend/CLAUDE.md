# HeMBDia frontend

Web app for a clinical research study on heavy menstrual bleeding (HMB) in Kisumu, Kenya. About 30 users, 10 at the same time. It handles sensitive health data, so security and clarity matter more than visual effects.

This folder is the frontend only. The backend (FastAPI + PostgreSQL) is a separate project and does not exist yet. Do not create backend code here.

## Current scope

### 1. Login and account pages (built)

| Route | Page | Who can open it |
|---|---|---|
| `/login` | Sign in | Signed-out users |
| `/create-account` | Name and email form, then a "Request sent" message | Signed-out users |
| `/pending` | "Your account is waiting for approval" | Signed in, no role |
| `/` | Placeholder home: user's name, role, sign-out button. Signed-out users go to `/login` | Signed in, with a role |
| `/unauthorized` | "You don't have access to this page" | Anyone |
| `*` | Not found | Anyone |

Real Microsoft Entra login is not connected yet.

### 2. Data Loader workspace (removed)

The first version was built from the wrong study document and was removed on 25 December 2026. Wait for the correct document before building it again. Do not reuse the old questions, skip rules or scoring.

### Not in scope

The Data Loader, Doctor, Viewer and Admin screens, AI results, Excel/CSV or REDCap import, DhoLuo and Swahili screens, and the backend. Do not build these until asked.

## Tech stack

- React 19 (19.2.1 or newer), TypeScript in strict mode, Vite. Never use Create React App.
- MUI for components, with one theme file
- React Router for navigation
- `@azure/msal-browser` and `@azure/msal-react`, v5, for login
- Vitest and React Testing Library for tests
- ESLint and Prettier

Use npm. Ask before adding any other dependency. TanStack Query is planned for later; do not install it yet.

MSAL v5 differs from most online examples. Check the installed package's types and Microsoft's current docs before using an API.

## How login works

Identity provider: Microsoft Entra External ID (an external tenant). It handles Microsoft, Google and email accounts, and gives the app one kind of token for all of them.

- Use one MSAL client with the redirect flow. No popups.
- Do not add a separate Google SDK, Firebase or Auth0.
- Never build a password field. Microsoft's hosted page collects passwords and handles password reset and MFA.
- Request `openid`, `profile` and `email` for now. The API scope comes later.

| Button | Request |
|---|---|
| Continue with Microsoft | `loginRedirect` with the domain hint from `VITE_MICROSOFT_DOMAIN_HINT`; if it is empty, send no hint |
| Continue with Google | `loginRedirect` with `domainHint: "Google"` |
| Continue with email | `loginRedirect` with no hint |
| Create an account | Opens `/create-account`. `loginRedirect` with `prompt: "create"` is ready but not used yet |

`prompt: "create"` and the Microsoft domain hint are not fully reliable in External ID. Keep every request in `src/auth/loginRequests.ts` so it can be changed in one place. If a hint is ignored, the user still reaches the general sign-in page, which is acceptable.

## Sign-up and roles

Anyone may create an account, but a new account has no access. An admin assigns a role in Entra, and the user then signs in again.

- Read the role from the ID token's `roles` claim. Values: `DataLoader`, `Doctor`, `Viewer`, `Admin`.
- No recognised role: send the user to `/pending`.
- `/create-account` collects first name, last name and email only, and sends them through `AuthService.requestAccount`. In mock mode nothing is sent. The real version needs the backend.
- Never let users pick or request a role on screen.
- Never give a default role when the claim is missing or unknown.
- Frontend role checks only control what is shown. The backend will enforce access.

## Login page design

Calm, clinical and simple. It should look like a trustworthy hospital tool, not a marketing page.

- Desktop: two panels. Left: navy panel with the logo and the name "HeMBDia", the line "Heavy menstrual bleeding research platform" as a headline, and line artwork of drops and a heartbeat. Right: the sign-in card on very light grey.
- Logo: `src/assets/hembdia-logo.svg` (white and sage) is the only logo. Always place it on navy. `favicon.svg` is the same logo on a navy square.
- Below 900px: one column, with a small navy header above the card.
- Card, top to bottom: heading "Sign in", the Microsoft, Google and email buttons, a divider, then "New here? Create an account" and the note "An administrator must approve new accounts."
- The three sign-in buttons have equal width and are at least 44px high.
- Use the official Microsoft and Google logos and follow their button branding rules. Store the logos as local SVG files.
- Colours: navy `#1F3A5F` primary, sage `#90ADA3` accent, `#E6E9ED` light grey, `#1B2430` text, white cards and pages, `#F5F7F9` behind the sign-in card. Put them in the theme; do not write hex values in components.
- No stock photos, gradients, animations, fake statistics or testimonials.

## States to handle

- MSAL starting or returning from a redirect: show a centred loader, never a flash of the login page
- Button clicked: disable all sign-in buttons and show progress on the one clicked
- User cancelled: return to `/login` with "Sign-in was cancelled. Please try again."
- Any other failure: "We couldn't sign you in. Please try again." Never show raw error text.
- Already signed in and opens `/login`: redirect to `/` or `/pending`
- Sign-out: use MSAL logout and return to `/login`

## Mock login for development

The Azure tenant is not ready yet, so the app must also run without it.

- `VITE_AUTH_MODE=mock` or `msal`.
- In mock mode, the sign-in buttons do nothing. Do not add a development sign-in box to the page. Tests pass a signed-in user to `createMockAuthService`.
- A production build with `VITE_AUTH_MODE=mock` must fail with a clear error.
- Both modes implement the same `AuthService` interface. Pages use the `useAuth()` hook and never import MSAL directly.

## Environment variables

Provide `.env.example` with these keys and no real values. Add `.env.local` to `.gitignore`.

```
VITE_AUTH_MODE=mock
VITE_ENTRA_CLIENT_ID=
VITE_ENTRA_AUTHORITY=https://<tenant-subdomain>.ciamlogin.com/
VITE_REDIRECT_URI=http://localhost:5173
VITE_MICROSOFT_DOMAIN_HINT=
```

In `msal` mode, stop at startup with a clear message if a required value is missing. Every `VITE_` value is visible in the browser, so never put a client secret in one.

## Folder structure

```
src/
  app/          App.tsx, router, providers
  auth/         AuthService, msal and mock versions, useAuth, loginRequests, route guards, roles
  pages/        LoginPage, PendingPage, HomePage, UnauthorizedPage, NotFoundPage
  components/   shared UI only
  theme/        MUI theme
  assets/       logos
```

## Security rules

- Never put tokens, names, emails or patient data in console logs, URLs or `localStorage`. Configure MSAL to use `sessionStorage`.
- Never read or store tokens by hand. Leave that to MSAL.
- Never commit secrets or real patient data. Use obviously fake data in mocks and tests.
- After login, return only to paths inside this app. Reject external return URLs.
- Never use `dangerouslySetInnerHTML`.
- Do not load analytics, fonts or scripts from third parties.

## Code rules

- Function components and named exports. No `any`.
- Keep components small, and keep auth logic out of page components.
- Accessibility target is WCAG 2.2 AA: full keyboard use, visible focus, labelled buttons, and errors announced to screen readers.
- Write interface text in plain English, with sentence case.

## Working style

1. For a new feature, show a short plan and wait for approval before writing code.
2. Work in small steps and stay within the current scope.
3. Before saying a task is done, run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`, and report the real results.
4. If something is unclear or conflicts with this file, ask.

## Done when

- All six login and account routes work for each role and for a user with no role, checked by tests
- Tests cover the route guards, missing or unknown roles, the four login requests, and the cancelled and failed states
- The login page works at 360px, 768px and 1440px wide, and by keyboard alone
- Lint, typecheck, tests and build all pass
- `README.md` explains how to run the app and how to switch from mock to real login