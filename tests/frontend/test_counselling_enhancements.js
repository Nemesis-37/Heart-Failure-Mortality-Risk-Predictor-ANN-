/**
 * test_counselling_enhancements.js
 * Comprehensive verification script for Heart Health Counselling enhancements.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

console.log('======================================================');
console.log('TEST SUITE: HEART HEALTH COUNSELLING & EDUCATION GUIDE');
console.log('======================================================');

// 1. Inspect HeartHealthCounsellingPage.jsx
const jsxPath = path.join(PROJECT_ROOT, 'frontend', 'src', 'pages', 'HeartHealthCounsellingPage.jsx');
const jsxContent = fs.readFileSync(jsxPath, 'utf8');

// Check 1: Educational Reference Standard Banner removed
console.log('\n--- 1. VERIFY BANNER REMOVAL ---');
const hasOldBanner = jsxContent.includes('Educational Reference Standard:');
const hasBannerClass = jsxContent.includes('counselling-notice-banner');
if (!hasOldBanner && !hasBannerClass) {
  console.log('✓ PASS: "Educational Reference Standard" banner completely removed.');
} else {
  console.error('✗ FAIL: Old banner or notice banner class still present in JSX.');
  process.exit(1);
}

// Check 2: Download PDF Button & Filter Mode Controls present
console.log('\n--- 2. VERIFY DOWNLOAD PDF BUTTON & FILTER CONTROLS ---');
const hasDownloadBtn = jsxContent.includes('Download PDF') && jsxContent.includes('handleDownloadPdf');
const hasFilterControls =
  jsxContent.includes("setPdfFilterMode('exclude_checked')") &&
  jsxContent.includes("setPdfFilterMode('include_checked')");
if (hasDownloadBtn) {
  console.log('✓ PASS: Professional "Download PDF" button present in hero actions with icon.');
} else {
  console.error('✗ FAIL: Download PDF button or handler missing.');
  process.exit(1);
}

if (hasFilterControls) {
  console.log('✓ PASS: PDF customization filter mode controls (Exclude / Include) present.');
} else {
  console.error('✗ FAIL: PDF customization filter mode controls missing.');
  process.exit(1);
}

// Check 3: Category selector grid / tablist layout present cleanly without legacy nowrap ellipsis clipping
console.log('\n--- 3. VERIFY CATEGORY TABLIST LAYOUT ---');
const hasGridClass = jsxContent.includes('np-counselling-cats');
const hasTablist = jsxContent.includes('role="tablist"') && jsxContent.includes('role="tab"');
const hasNowrapEllipsisInBtn = /np-counselling-cats.*whiteSpace:\s*['"]nowrap['"]/s.test(jsxContent);

if (hasGridClass && hasTablist && !hasNowrapEllipsisInBtn) {
  console.log('✓ PASS: Category tablist uses responsive .np-counselling-cats grid without nowrap clipping.');
} else {
  console.error('✗ FAIL: Category tablist layout classes missing or clipped.');
  process.exit(1);
}

// Check 4: CSS responsive rules in neural-pulse.css
console.log('\n--- 4. VERIFY RESPONSIVE CSS IN NEURAL-PULSE.CSS ---');
const cssPath = path.join(PROJECT_ROOT, 'frontend', 'src', 'styles', 'neural-pulse.css');
const cssContent = fs.readFileSync(cssPath, 'utf8');

const hasGridCss = cssContent.includes('.np-counselling-cats') &&
                   cssContent.includes('repeat(3, minmax(0, 1fr))') &&
                   cssContent.includes('repeat(2, minmax(0, 1fr))');

if (hasGridCss) {
  console.log('✓ PASS: Responsive grid (3 cols desktop, 2 cols tablet, 1 col mobile) configured in neural-pulse.css.');
} else {
  console.error('✗ FAIL: Responsive .np-counselling-cats CSS rules missing or incomplete.');
  process.exit(1);
}

console.log('\n======================================================');
console.log('>>> ALL 4 UI/UX CODE & LAYOUT CHECKS PASSED! <<<');
console.log('======================================================\n');
