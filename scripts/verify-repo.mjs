import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const checks = [];
const ok = (label, condition, detail = '') => {
  checks.push(label);
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
};

const coachSourcePath = path.join(root, 'src/lib/coach-catalogue.ts');
const coachSource = fs.readFileSync(coachSourcePath, 'utf8');
const match = coachSource.match(/export const COACH_CATALOGUE:\s*Coach\[\]\s*=\s*(\[[\s\S]*\])\s+as Coach\[\];/);
let coaches = [];
try { coaches = match ? JSON.parse(match[1]) : []; } catch (error) { failures.push(`Embedded coach catalogue is not valid JSON: ${error.message}`); }
ok('Embedded coach catalogue has exactly 22 entries', coaches.length === 22, `found ${coaches.length}`);
ok('Coach IDs are unique', new Set(coaches.map(c => c.id)).size === coaches.length);
const coachSetSource = fs.readFileSync(path.join(root, 'src/lib/coach-catalogue.ts'), 'utf8');
ok('Virtual Coaches Set 43 is exported', coachSetSource.includes("id: 'coach-set-43'") && coachSetSource.includes('order: 43'));
ok('Coaches Set 43 is reachable from the home screen', fs.readFileSync(path.join(root, 'src/app/page.tsx'), 'utf8').includes('/live/coach-set-43') && fs.readFileSync(path.join(root, 'src/app/page.tsx'), 'utf8').includes('/auction/present/coach-set-43'));
ok('Public and staff presentation routes resolve virtual Set 43', fs.readFileSync(path.join(root, 'src/app/live/[slug]/page.tsx'), 'utf8').includes('COACHES_SET_43') && fs.readFileSync(path.join(root, 'src/app/auction/present/[slug]/page.tsx'), 'utf8').includes('COACHES_SET_43'));

ok('Official source rulebook PDF is shipped', fs.existsSync(path.join(root, 'public/docs/ipl-auction-showdown-rulebook.pdf')));
ok('Official Margazhi wordmark is shipped', fs.existsSync(path.join(root, 'public/brand/margazhi27-wordmark-white.webp')));
const rulesPage = fs.readFileSync(path.join(root, 'src/app/rulebook/page.tsx'), 'utf8');
ok('Rulebook summary reflects the official ₹80 crore purse', rulesPage.includes('₹80 crore'));
ok('Rulebook summary includes the published coach scoring formula', rulesPage.includes('0.30 × W') && rulesPage.includes('0.25 × LPS'));
ok('Legacy incorrect budget/squad rules are absent', !rulesPage.includes('100 Crores') && !rulesPage.includes('18 players') && !rulesPage.includes('25 players'));


ok('All embedded entries are typed as coaches', coaches.every(c => c.assetType === 'coach'));
ok('Coach records contain names and numeric reserve prices', coaches.every(c => typeof c.playerName === 'string' && c.playerName.trim() && Number.isFinite(c.reservePrice)));

const staffEmail = 'sports@iitmparadox.org';
const access = fs.readFileSync(path.join(root, 'src/lib/access.ts'), 'utf8');
const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
ok('Client staff identity matches official email', access.includes(`'${staffEmail}'`));
ok('Firestore staff identity matches official email', rules.includes(`'${staffEmail}'`));
ok('Legacy Firestore coaches collection is closed', /match\s+\/coaches\/\{[^}]+\}\s*\{\s*allow read, create, update, delete:\s*if false;/s.test(rules));

const coachesPage = fs.readFileSync(path.join(root, 'src/app/coaches/page.tsx'), 'utf8');
ok('Coach directory uses embedded catalogue', coachesPage.includes("from '@/lib/coach-catalogue'"));
ok('Coach directory defines staff visibility guard', /const\s+\{\s*user\s*\}\s*=\s*useUser\(\)/.test(coachesPage) && /const\s+isStaff\s*=\s*isAuctionStaff\(user\)/.test(coachesPage));
for (const page of ['src/app/sets/create/page.tsx', 'src/app/sets/edit/[slug]/page.tsx']) {
  const pageSource = fs.readFileSync(path.join(root, page), 'utf8');
  ok(`${page} uses bundled coach data`, pageSource.includes("from '@/lib/coach-catalogue'") && !/collection\(\s*firestore\s*,\s*['"]coaches['"]\s*\)/.test(pageSource));
}
const aboutPage = fs.readFileSync(path.join(root, 'src/app/credits/page.tsx'), 'utf8');
ok('About/contact page uses the official email', aboutPage.includes('SPORTS@IITMPARADOX.ORG') && aboutPage.includes('mailto:sports@iitmparadox.org'));
ok('Public self-signup route is removed', !fs.existsSync(path.join(root, 'src/app/signup/page.tsx')));
ok('No application source queries legacy coaches collection', (() => {
  const files = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
    }
  };
  walk(path.join(root, 'src'));
  return files.every(file => !/collection\(\s*firestore\s*,\s*['"]coaches['"]\s*\)/.test(fs.readFileSync(file, 'utf8')));
})());

const sourceRoot = path.join(root, 'src');
const sourceFiles = [];
const walkSource = dir => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSource(full);
    else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) sourceFiles.push(full);
  }
};
walkSource(sourceRoot);
const resolveLocal = (from, spec) => {
  const base = spec.startsWith('@/') ? path.join(sourceRoot, spec.slice(2)) : path.resolve(path.dirname(from), spec);
  return [base, ...['.ts','.tsx','.js','.jsx','.json'].map(ext => base + ext), path.join(base,'index.ts'), path.join(base,'index.tsx')].some(p => fs.existsSync(p) && fs.statSync(p).isFile());
};
const missingImports = [];
for (const file of sourceFiles) {
  const text = fs.readFileSync(file, 'utf8');
  for (const [, spec] of text.matchAll(/(?:from\s+|import\s+)['"]([^'"]+)['"]/g)) {
    if ((spec.startsWith('@/') || spec.startsWith('.')) && !resolveLocal(file, spec)) missingImports.push(`${path.relative(root,file)} -> ${spec}`);
  }
}
ok('All local source imports resolve', missingImports.length === 0, missingImports.join(', '));

if (failures.length) {
  console.error(`Repository verification failed (${failures.length}/${checks.length} checks):`);
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  process.exit(1);
}
console.log(`Repository verification passed (${checks.length} checks).`);
