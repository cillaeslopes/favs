// Writes latest.json, which the app reads (from the public repo) to offer updates, from the
// newest finished EAS build of the APK profile. Run after a build, then commit and push it:
//   npm run release:latest
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const PROFILE = 'preview';

const output = execFileSync(
  'npx',
  [
    'eas-cli@latest',
    'build:list',
    '--platform=android',
    `--build-profile=${PROFILE}`,
    '--status=finished',
    '--limit=1',
    '--json',
    '--non-interactive',
  ],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
);

const [build] = JSON.parse(output);
const url = build?.artifacts?.applicationArchiveUrl ?? build?.artifacts?.buildUrl;
const number = Number.parseInt(build?.appBuildVersion ?? '', 10);
if (!build || !build.appVersion || !Number.isInteger(number) || !url) {
  console.error(`No finished "${PROFILE}" Android build with an APK found.`);
  process.exit(1);
}

const latest = { version: build.appVersion, build: number, url };
writeFileSync(new URL('../latest.json', import.meta.url), `${JSON.stringify(latest, null, 2)}\n`);
console.log(`latest.json → ${latest.version} (${latest.build}), expires ${build.expirationDate}`);
