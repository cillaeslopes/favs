This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Project context

- **Purpose:** a study lab for AI-assisted development. Code quality, clear architecture and small, verifiable changes matter more than feature speed.
- **Target platform:** Android only (`"platforms": ["android"]` in `app.json`). Don't add web or iOS code, `*.web.tsx`/`*.ios.tsx` files or iOS-only libraries unless asked.
- **Runtime:** physical Android devices via **Expo Go**. Use only modules bundled in Expo Go. If a library needs custom native code, stop and ask before adding it: it would require a development build.
- **Package manager:** npm (`package-lock.json`). Node version is in `.nvmrc`.
- Decisions are recorded in `docs/decisions/` (ADRs). Read them before proposing structural changes, and add a new ADR when making one.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

```bash
npm run check              # typecheck + lint + tests — MUST pass before declaring any task done
npm run typecheck          # tsc --noEmit
npm run lint               # expo lint (ESLint + Prettier)
npm run format             # prettier --write .
npm test                   # jest
npm run android            # expo start --go: scan the QR code with Expo Go (no adb/Android SDK on this machine)
npx expo install <package> # ALWAYS use instead of npm install — resolves SDK-compatible versions
npx expo-doctor            # diagnose dependency and config issues
npx expo install --fix     # fix incompatible package versions
```

Note: `npx expo install <pkg> -- --save-dev` may put SDK-versioned packages (e.g. `jest-expo`) in `dependencies`; check `package.json` afterwards and move dev tools to `devDependencies`.

## Architecture

Feature-based structure with thin routes (see `docs/decisions/0002-architecture.md`):

```
src/
  app/            # routes only (Expo Router). Screens are thin: compose features, no business logic.
  features/<name>/
    components/   # UI specific to this feature
    hooks/        # state and behavior
    services/     # data access, side effects, pure domain logic
    types.ts
    index.ts      # public API — the only entry point other code may import
  components/ui/  # reusable, domain-agnostic primitives (Text, Button, Screen…)
  theme/          # design tokens: palette, colors, typography, spacing/radius
  lib/            # infrastructure and pure utils (storage, http, formatting)
  hooks/          # cross-cutting hooks (not tied to a feature)
  i18n/           # i18next setup, language detection/preference, translation JSON (locales/<lang>/<ns>.json)
test/             # tests for routes (tests must never live inside src/app/)
```

Dependency rules (enforced by ESLint in `eslint.config.js`):

- Only `src/app/` may import from `src/app/`.
- `components/`, `theme/`, `lib/`, `hooks/` and `i18n/` must not import from `features/`.
- Import features only through their public API: `@/features/<name>`, never `@/features/<name>/...`.
- Inside a feature, use relative imports. Across layers, use the `@/` alias.
- Create a new feature folder only when there is real code for it. Don't create empty layers in advance.

State and data:

- Start with local state (`useState`/`useReducer`) and Context. Don't add a state or data-fetching library without asking.
- Links and collections live in favs-api, never on the phone (see `docs/decisions/0013-api-as-storage.md`). Call it only through `apiRequest` from `@/lib/api`, inside a feature's services. Change what's on screen after the API confirms, and tell the user when it fails.
- Keep logic out of components: put it in hooks and services so it's testable without rendering.

## Conventions

- File names: `kebab-case` (`favorite-card.tsx`, `use-favorites.ts`). Components: `PascalCase` named exports. Route files use default exports (Expo Router requirement).
- TypeScript is `strict`. Don't use `any`, `@ts-ignore` or non-null assertions to silence errors: fix the types.
- Prefer `async`/`await` with `try`/`catch` to `.then()`, `.catch()` and `.finally()` chains. An effect can't be async: declare an async function inside it and call it.
- Always use braces, with the body on its own line, even for a one-line `if` (`if (!link) return` is a lint error: `curly`).
- Theme: all colors, fonts and spacing live in `src/theme` (import from `@/theme`). Use semantic tokens (`colors.primary`, `colors.textSecondary`…), never `palette` values or literals: hard-coded hex/rgb/hsl colors outside `src/theme` are a lint error. To change a color, edit `palette.ts`; to change what a role uses, edit `colors.ts`. Never use `accent` (yellow) for text or icons on light backgrounds (contrast 1.6:1). Use `spacing.*` and `radius.*` for gaps, padding and corners, and keep layouts generous. The app is light-mode only (`userInterfaceStyle: "light"`). Styles: `StyleSheet.create`.
- Text: always use `Text` from `@/components/ui` with `variant` and `color` (a color token) props. Chilanka variants (`title`, `subtitle`, `body`) are for titles, calls to action and collection names. Kedebideri variants (`eyebrow`, `meta`, `label`) are for metadata, domains, counters and secondary info. Importing `Text` from `react-native` is a lint error. Fonts, including the Material Symbols icon font, are loaded with `useFonts` in `src/app/_layout.tsx` before the splash hides. Names, files and the type scale live in `src/theme/typography.ts`. Both fonts have a single weight: create hierarchy with size, not `fontWeight`. `TextInput` doesn't go through `Text`: set `fontFamily` from `typography` explicitly (see `SearchField`).
- Icons: use `Icon` from `@/components/ui` (typed Material Symbols names). It wraps `expo-symbols`, which on Android is pure JS and works in Expo Go. Never pass a plain string name to `SymbolView` directly: it renders only on iOS. Icons are decorative: put the `accessibilityLabel` on the pressable around them. **Exception — collection icons** are Lucide, from its icon font (`lucide-static`, loaded with the app fonts), offered from the curated groups in `COLLECTION_ICON_GROUPS` (add an icon there and give it a name in every language), stored by Lucide name (`paw-print`) and only if offered (anything else loads as `folder`), drawn only through `CollectionIcon`/`CollectionGlyph` and looked up through `collections/icons.ts` (see `docs/decisions/0009-lucide-collection-icons.md`). Don't use Lucide anywhere else.
- Images: render every image with `ImageWithFallback` from `@/components/ui`, with explicit dimensions, so a failed or missing image keeps the layout.
- Tests: Jest + `@testing-library/react-native` 14 (no `react-test-renderer`, it's deprecated). Name files `*-test.ts(x)`, inside a `test/` folder next to the code they cover (Jest only finds tests there). `render` and `fireEvent` are async: always `await` them, or events leak into the next test. Mocks are cleared before each test (`clearMocks`), and the RN preset already mocks `Linking`. Screens that read safe-area insets need a `SafeAreaProvider` with `initialMetrics` in the test. Test behavior, not implementation. Prefer tests for services and hooks.
- Keep changes small and focused; one concern per change.

## Internationalization

Supported languages: `en` (fallback) and `pt-BR`. Setup in `src/i18n` (i18next + react-i18next + expo-localization + AsyncStorage); decision record in `docs/decisions/0003-internationalization.md`.

- **No hard-coded UI text.** Every user-facing string (text, placeholders, titles, alerts, accessibility labels and hints) comes from `t()`. Literal text in JSX is a lint error (`react/jsx-no-literals`); strings passed through props aren't caught by lint, so check them in review.
- **Never translate user content**: collection names, link titles, tags, URLs and domains are rendered as-is. Insert them into translated sentences with interpolation: `t('linkCard.moreActions', { title: link.title })`.
- **Resources**: `src/i18n/locales/<lang>/<namespace>.json`. Namespaces: `common` (tabs, screen titles, shared actions and states), `home` (Home screen and its cards), `addLink` (the add/edit link form), `allLinks` (the All links screen), `collections` (collection pickers and screens), `tags` (the Tags tab), `about` (the About page), `account` (the Account screen: sign in, sign up, sign out), `library` (what shows while the account's data loads or can't) and `shares` (sharing with a link, and what others shared). Add a namespace per new screen/area and register it in `settings.ts`, `index.ts` and `i18next.d.ts`.
- **Keys** are semantic, in English, nested by area: `header.title`, `collections.seeAllLabel`. English is the source of truth and types the keys: an unknown key is a type error. Every key must exist in every language (tested).
- **Usage**: `const { t } = useTranslation('home')`; other namespaces with a prefix (`t('common:actions.seeAll')`). Translate in screens and features; `components/ui` stays i18n-agnostic and receives ready-made strings through props.
- **Plurals**: pass `count` and define the categories the language needs (`_one`, `_other`; pt-BR also `_many`; optional `_zero` for a special empty text). A test checks that no language misses a category. Hermes lacks `Intl.PluralRules`: the `intl-pluralrules` polyfill is loaded first in `src/i18n/index.ts`.
- **Numbers and dates**: format through i18next so they follow the current language: `{{count, number}}`, `{{date, datetime}}` (options via `formatParams`). Don't build number/date strings by hand or with `toString()`.
- **Casing is style**: translations use sentence case; uppercase comes from the `eyebrow` variant (`textTransform`).
- **Language selection**: manual choice (`setLanguage`) wins over the device language and is persisted; `clearLanguagePreference()` goes back to the device. Without a manual choice the app follows device changes on foreground. Use these functions from `@/i18n`; never call `i18n.changeLanguage` directly from UI code.
- **Tests**: import `i18n` from `@/i18n` and `await i18n.changeLanguage('en')` in `beforeEach` so tests don't depend on the device locale. AsyncStorage uses the package's official mock (`jest.setup.ts`).
- **API in tests**: `@/lib/api` is replaced by an in-memory one everywhere. Use `seedApi`, `savedLinks`, `savedCollections` and `failNextRequest` from `@/lib/test/fake-api`.

## Commits

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), enforced by commitlint in a husky `commit-msg` hook (`commitlint.config.js`). A husky `pre-push` hook runs `npm audit --audit-level=high` and blocks the push on high or critical vulnerabilities (moderate ones are reported but don't block: today they're all transitive through `expo`/`jest` with no non-breaking fix). Never bypass either hook with `--no-verify`.

```
<type>(<optional-scope>): <subject>

<optional body: what and why, wrapped at 100 columns>
```

- `type`: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- `scope`: kebab-case, usually the feature or layer (`favorites`, `theme`, `deps`).
- `subject`: imperative, lowercase start, no final period; header max 72 characters.
- Breaking changes: `feat!: ...` or a `BREAKING CHANGE:` footer.
- Run `npm run check` before committing. Validate a message without committing: `echo "<msg>" | npx commitlint`.

## Versions

- **A change that deeply modifies the app needs a new version**: raise `version` in `app.json` as part of that change, and tell the user it needs a new APK. This includes a new or removed feature, a change in how data is stored or in how people use a main screen, and anything native (`app.json` config, permissions, libraries with native code). Small fixes, texts and refactors don't.
- Major (`3.0.0`) when something people use is removed or works differently; minor (`2.4.0`) when something is added. If one version has both, use major. Raise it once per release, not once per commit: compare with `latest.json`, which has the published version.
- Ask before generating the APK (`npm run apk`) and before pushing `latest.json`, which announces it to users.
- People keep using old versions, so `favs-api` never has breaking changes. If the app needs the API to behave differently, add to the API and publish it before the app.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Typed routes are enabled (`experiments.typedRoutes`); the React Compiler is enabled (`experiments.reactCompiler`), so avoid manual `useMemo`/`useCallback` unless measured.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `npx eas-cli@latest <command>`; substitute that for bare `eas` in docs examples. Before the first build, `android.package` must be set in `app.json`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
- `example/` holds the original create-expo-app template for reference only. It is git-ignored and excluded from lint, typecheck and tests. Don't import from it.
