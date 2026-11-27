---
name: fix-npm-vulnerabilities
description: Fix npm audit vulnerabilities in this Expo project without breaking the SDK. Triages advisories (runtime vs tooling, direct vs transitive), applies the safest fix (Expo-aligned upgrades, non-forced audit fixes, scoped overrides), verifies with expo-doctor, checks and an Android bundle, and reports what's left. Use with an optional minimum severity (low, moderate, high, critical) or "plan" to only report.
argument-hint: '[low|moderate|high|critical] [plan]'
disable-model-invocation: true
---

# Fix npm vulnerabilities

Fix the vulnerabilities reported by `npm audit` in this repository, safely for an Expo app that
runs in Expo Go. Follow AGENTS.md and CLAUDE.md; the rules below add to them.

Arguments: `$ARGUMENTS`

## 0. Arguments

- A severity (`low`, `moderate`, `high`, `critical`): fix advisories at that level and above.
  Default: `moderate`. Advisories below the threshold are listed, not fixed.
- `plan`: triage and propose fixes only. Change nothing and stop after the report.
- Anything else: say how you interpreted it before starting.

## 1. Rules

- **Never run `npm audit fix --force`.** In this project it "fixes" advisories by downgrading or
  jumping `expo` across SDK majors, which breaks the app.
- **Never change the Expo SDK major version** (`expo` and the `~NN.x` SDK packages) without
  asking. SDK upgrades are their own change, with their own ADR.
- **SDK-versioned packages go through Expo.** Use `npx expo install <pkg>` or
  `npx expo install --fix`, never `npm install <pkg>@x`, for anything Expo pins (`expo-*`,
  `react`, `react-native`, `react-native-*`, `jest-expo`…). `npm install` with no arguments is
  fine to apply `overrides` or refresh the lockfile.
- **No new native code.** A fix that needs a library with native code outside Expo Go needs a
  development build: stop and ask (AGENTS.md).
- **Don't hide advisories.** No `--omit` tricks, `.npmrc` `audit=false`, audit-level changes in
  `.husky/pre-push`, or deleting the lockfile to make the report look clean.
- **Smallest change that fixes it.** One concern per change: dependency fixes only, no
  refactors. Don't commit unless the user asks (AGENTS.md "Commits" if they do: `fix(deps): …`).
- Stop and ask whenever a fix needs a breaking upgrade, an override outside the parent's declared
  range, or a change to app code.

## 2. Baseline

1. Check the working tree (`git status`). If `package.json` or `package-lock.json` have
   uncommitted changes, stop and ask: they'd be mixed into this change.
2. Run and keep the outputs:
   - `npm audit --json` (all dependencies), and `npm audit --omit=dev` (what ships in the app).
   - `npx expo install --check` (packages behind the SDK's expected versions).
   - `npx expo-doctor`.
3. For each advisory, record: package, severity, advisory id/URL, vulnerable range, fixed
   version, the path that pulls it in (`npm ls <pkg>` or `npm explain <pkg>`), whether it's direct
   or transitive, and whether it's **runtime** (bundled into the app) or **tooling** (CLI, Metro,
   Jest, ESLint, build scripts: runs only on developer machines and CI).

## 3. Triage

Order the work by real risk, not by count:

1. Runtime advisories at or above the threshold.
2. Tooling advisories that process untrusted input on developer machines or CI.
3. The rest of the tooling advisories.

For each one, pick the first strategy that works, in this order:

1. **Expo alignment.** If `npx expo install --check` lists the package (or a parent) as behind,
   run `npx expo install --fix`. Expo patch releases often carry the dependency fixes.
2. **Compatible update.** `npm audit fix` (without `--force`), or `npm update <pkg>` for a
   transitive package whose parent's declared range already allows the fixed version.
   Afterwards, diff `package.json` and `package-lock.json`: reject any change that moves an
   SDK-pinned package away from the version `npx expo install --check` expects.
3. **Direct dependency upgrade.** For direct, non-SDK packages: upgrade within the major version.
   For SDK packages: only to the version Expo expects for this SDK.
4. **Scoped `overrides`.** For a transitive package with no fix reachable through its parent,
   add an entry to `overrides` in `package.json`, scoped to the parent when possible
   (`"overrides": { "parent": { "vuln-pkg": "^x.y.z" } }`). Only use a version inside the range
   the parent declares, or one whose changelog shows no breaking change for that parent; check
   with `npm ls <pkg>`. Then run `npm install`. Note each override's reason in the report, so it
   can be removed when the parent catches up.
5. **Accept and document.** When the only fix is breaking (e.g. a new Expo SDK major) or doesn't
   exist yet, leave it, and say why it's acceptable for now (e.g. tooling-only, not reachable
   with untrusted input) and what would remove it (e.g. "fixed by Expo SDK NN").

With `plan`, stop here and go to the report.

## 4. Verify

After the changes, all of these must pass, or the change is reverted or reworked:

1. `npm audit` again (and `npm audit --omit=dev`): compare with the baseline.
2. `npx expo install --check` and `npx expo-doctor`: no new mismatches. A difference that
   existed in the baseline isn't a regression, but say so.
3. `npm run check` (typecheck, lint, tests).
4. Android bundle check (CLAUDE.md): `npx expo export --platform android --output-dir <tmp>`,
   with a scratch directory outside the repo as `<tmp>`.
5. `npm audit --audit-level=high` exits 0, so the pre-push hook won't block the push, unless an
   unfixable high/critical advisory was accepted in section 3; then say so explicitly.

If a step can't run (e.g. no network for `npm audit`), report it as not verified. Never assume
it passed.

## 5. Report

Reply with:

- **Before → after:** counts by severity, total and runtime-only (`--omit=dev`).
- **Fixed:** each advisory, how (strategy from section 3), and the package changes
  (`name old → new`).
- **Overrides added:** package, version, scope, reason, and when to remove it.
- **Remaining:** each advisory left, why it's acceptable for now or what it needs (and whether
  it needs the user's decision).
- **Verification:** each check from section 4 and its result.
- **Files changed:** normally only `package.json` and `package-lock.json`. Anything else must be
  explained.

End there. Don't commit unless asked.
