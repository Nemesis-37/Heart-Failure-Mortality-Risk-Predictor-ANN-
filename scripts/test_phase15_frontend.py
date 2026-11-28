"""
Phase 15 Frontend Transformation Verification Suite
--------------------------------------------------
Verifies:
1. Production bundle code-splitting & target byte reductions vs Phase 14 baseline.
2. Neural Pulse design tokens, tabular numerals, @container queries, @supports(subgrid),
   dvh/safe-area rules, reduced-motion, reduced-transparency, high-contrast CSS rules.
3. MotionConfig reducedMotion="user", zero forbidden heavy libs (GSAP/Three/tsParticles),
   zero undefined CSS classes, and zero raw emojis across active clinical/auth screens.
4. Vite SSR rendering across all 14 redesigned views/modals with real payloads.
5. Doctor-scoped SWR cache isolation & logout cleanup verification in Node.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"
RESULTS = {"passed": 0, "failed": 0, "details": []}


def check(name: str, condition: bool, detail: str = "") -> None:
    if condition:
        RESULTS["passed"] += 1
        print(f"[PASS] {name}" + (f" — {detail}" if detail else ""))
    else:
        RESULTS["failed"] += 1
        print(f"[FAIL] {name}" + (f" — {detail}" if detail else ""))
    RESULTS["details"].append({"name": name, "passed": bool(condition), "detail": detail})


def test_package_and_tokens() -> None:
    pkg = json.loads((FRONTEND / "package.json").read_text(encoding="utf-8"))
    deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
    check("Package installs motion", "motion" in deps, f"version={deps.get('motion')}")
    check("Package installs lucide-react", "lucide-react" in deps, f"version={deps.get('lucide-react')}")
    forbidden_libs = [k for k in ("gsap", "three", "@react-three/fiber", "tsparticles") if k in deps]
    check("No heavy animation/WebGL packages in package.json", len(forbidden_libs) == 0, str(forbidden_libs))

    main_jsx = (FRONTEND / "src" / "main.jsx").read_text(encoding="utf-8")
    check("MotionConfig reducedMotion='user' wraps App", "MotionConfig" in main_jsx and 'reducedMotion="user"' in main_jsx)

    np_css = (FRONTEND / "src" / "styles" / "neural-pulse.css").read_text(encoding="utf-8")
    required_tokens = [
        "--bg-void: #04070D",
        "--bg-primary: #070D18",
        "--bg-elevated: #0B1120",
        "--bg-secondary: #101827",
        "--accent-cyan: #00F0FF",
        "--accent-blue: #0072FF",
        "--accent-violet: #8B5CF6",
        "--text-primary: #F8FAFC",
        "--text-secondary: #94A3B8",
        "--text-muted: #8496AE",
        "--risk-low: #10B981",
        "--risk-moderate: #F59E0B",
        "--risk-high: #FF2E54",
    ]
    missing_tokens = [t for t in required_tokens if t not in np_css]
    check("All Neural Pulse color tokens defined", len(missing_tokens) == 0, f"missing={missing_tokens}")
    check("Light theme tokens defined", "html:not(.dark)" in np_css)
    check("Tabular numerals enabled", "tabular-nums" in np_css)
    check("CSS @container queries used", "@container (" in np_css)
    check("CSS subgrid Progressive Enhancement", "grid-template-rows: subgrid" in np_css)
    check("Mobile dynamic viewport & safe-area rules", "100dvh" in np_css and "safe-area-inset" in np_css)
    check("Prefers-reduced-motion media query", "@media (prefers-reduced-motion: reduce)" in np_css)
    check("Prefers-reduced-transparency media query", "@media (prefers-reduced-transparency: reduce)" in np_css)
    check("Prefers-contrast: more media query", "@media (prefers-contrast: more)" in np_css)


def test_bundle_assets() -> None:
    assets_dir = FRONTEND / "dist" / "assets"
    check("Production dist/assets exists", assets_dir.exists(), str(assets_dir))
    if not assets_dir.exists():
        return

    files = list(assets_dir.iterdir())
    main_js = [f for f in files if f.name.startswith("index-") and f.name.endswith(".js")]
    main_css = [f for f in files if f.name.startswith("index-") and f.name.endswith(".css")]

    check("Entry JS bundle reduced below 450 kB", len(main_js) == 1 and main_js[0].stat().st_size < 450_000,
          f"{main_js[0].name}={main_js[0].stat().st_size} B" if main_js else "missing")
    import gzip
    css_gz_len = len(gzip.compress(main_css[0].read_bytes())) if main_css else 0
    check(
        "Entry CSS bundle within budget (< 150 kB raw, < 35 kB gzip)",
        len(main_css) == 1 and main_css[0].stat().st_size < 150_000 and css_gz_len < 35_000,
        f"{main_css[0].name}={main_css[0].stat().st_size} B (gzip={css_gz_len} B)" if main_css else "missing",
    )

    expected_lazy_prefixes = [
        "DoctorRegister-",
        "DoctorOtpVerification-",
        "AdminDashboard-",
        "DoctorDashboard-",
        "PredictionResultsPage-",
        "PatientAssessmentsPage-",
        "ClinicalGuidePage-",
        "PredictionHistoryPage-",
        "HeartHealthCounsellingPage-",
        "DoctorProfilePhotoModal-",
    ]
    js_names = [f.name for f in files if f.name.endswith(".js")]
    missing_chunks = [p for p in expected_lazy_prefixes if not any(n.startswith(p) for n in js_names)]
    check("All 10 lazy route/modal JS chunks built", len(missing_chunks) == 0, f"missing={missing_chunks}")


def test_css_and_emoji_hygiene() -> None:
    np_css = (FRONTEND / "src" / "styles" / "neural-pulse.css").read_text(encoding="utf-8")
    adm_css = (FRONTEND / "src" / "AdminDashboard.css").read_text(encoding="utf-8")
    auth_css = (FRONTEND / "src" / "AuthPages.css").read_text(encoding="utf-8")
    defined = set(re.findall(r"\.([a-zA-Z0-9_-]+)", np_css + adm_css + auth_css))

    tw_prefixes = (
        "flex", "grid", "gap", "p-", "px-", "py-", "pt-", "pb-", "pl-", "pr-",
        "m-", "mt-", "mb-", "ml-", "mr-", "mx-", "my-", "w-", "h-", "min-", "max-",
        "text-", "font-", "bg-", "border", "rounded", "shadow", "items-", "justify-",
        "space-", "overflow", "relative", "absolute", "fixed", "inset", "z-",
        "opacity", "transition", "duration", "cursor", "select", "leading", "tracking",
        "hidden", "block", "inline", "col-", "row-", "sm:", "md:", "lg:", "xl:",
        "hover:", "focus:", "shrink-", "grow-", "truncate", "uppercase", "lowercase",
        "tabular-nums", "backdrop-", "antialiased", "sr-only",
    )

    undef_hits = []
    emoji_hits = []
    for p in sorted((FRONTEND / "src").rglob("*.jsx")):
        if p.name in ("ModelPerformancePage.jsx", "PlaceholderPage.jsx"):
            continue
        src = p.read_text(encoding="utf-8")
        for _, attr in re.findall(r"className=([\"\'])(.*?)\1", src):
            for c in attr.split():
                if not c or c.startswith("{") or c in defined:
                    continue
                if any(c.startswith(pr) for pr in tw_prefixes):
                    continue
                undef_hits.append(f"{p.name}:{c}")
        for i, ln in enumerate(src.splitlines(), 1):
            st = ln.strip()
            if st.startswith("//") or st.startswith("*"):
                continue
            if any((ord(ch) > 0x2600 and ord(ch) not in (0x2713, 0x2714, 0x2715, 0x2716)) or ord(ch) in (0x23F3, 0x2139, 0x26A0) for ch in ln):
                emoji_hits.append(f"{p.name}:L{i}")

    check("Zero undefined custom CSS classes across active JSX", len(undef_hits) == 0, str(undef_hits[:10]))
    check("Zero raw UI emojis across active JSX", len(emoji_hits) == 0, str(emoji_hits[:10]))


def test_ssr_and_swr_in_node() -> None:
    node_script = r"""
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import assert from 'node:assert/strict';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  // 1. Verify Doctor-scoped SWR cache isolation & clearing
  const makeStorage = () => {
    const map = new Map();
    return {
      get length() { return map.size; },
      key(i) { return Array.from(map.keys())[i] ?? null; },
      getItem(k) { return map.get(k) ?? null; },
      setItem(k, v) { map.set(k, String(v)); },
      removeItem(k) { map.delete(k); },
      clear() { map.clear(); },
    };
  };
  globalThis.window = globalThis;
  globalThis.localStorage = makeStorage();
  globalThis.sessionStorage = makeStorage();

  const swr = await server.ssrLoadModule('/src/utils/swrCache.js');
  const docA = { doctorId: 101, email: 'alpha@hospital.org' };
  const docB = { doctorId: 202, email: 'beta@hospital.org' };
  const keyA = swr.buildSwrKey(swr.getDoctorCacheScope(docA), 'dashboard-summary');
  const keyB = swr.buildSwrKey(swr.getDoctorCacheScope(docB), 'dashboard-summary');
  assert.notEqual(keyA, keyB, 'SWR keys must isolate by doctor scope');
  swr.writeSwrCache(keyA, { total: 42 });
  assert.equal(swr.readSwrCache(keyA).hit, true);
  assert.equal(swr.readSwrCache(keyA).data.total, 42);
  assert.equal(swr.readSwrCache(keyB).hit, false, 'Doctor B must not read Doctor A cache');
  swr.clearAllSwrCache();
  assert.equal(swr.readSwrCache(keyA).hit, false, 'Logout cache clear removes SWR entries');
  console.log('NODE_SWR_OK');

  // Restore clean SSR environment (no partial window mock) before SSR component renders
  delete globalThis.window;
  delete globalThis.localStorage;
  delete globalThis.sessionStorage;

  // 2. Render all major views via SSR
  const dummyDoctor = {
    doctor_id: 12,
    full_name: 'Dr. Elena Rostova',
    email: 'elena.rostova@cardiopredict.org',
    medical_degree: 'MD Cardiology',
    verification_status: 'APPROVED',
  };

  const sampleResult = {
    patientRef: 'PT-2026-P15',
    assessmentCode: 'ASM-501',
    predictionCode: 'PRD-909',
    displayTimestamp: 'Nov 27, 2026, 03:00 AM',
    patientInputs: {
      patient_reference_id: 'PT-2026-P15',
      age: 68, anaemia: 1, creatinine_phosphokinase: 582, diabetes: 0,
      ejection_fraction: 30, high_blood_pressure: 1, platelets: 245000,
      serum_creatinine: 1.9, serum_sodium: 132, sex: 1, smoking: 0,
    },
    predictionResponse: {
      predicted_class: 1,
      predicted_probability: 0.684,
      risk_label: 'High Risk',
      threshold: 0.5,
      model_used: 'Logistic Regression',
      model_name: 'Logistic Regression',
      clinical_disclaimer: 'This output comes from an educational machine-learning prototype and is not a confirmed medical diagnosis.',
      feature_contributions: [
        { feature: 'serum_creatinine', label: 'Serum Creatinine', display_value: '1.9 mg/dL', contribution: 0.74, impact: 'increases_risk' },
        { feature: 'ejection_fraction', label: 'Ejection Fraction', display_value: '30%', contribution: 0.62, impact: 'increases_risk' },
        { feature: 'serum_sodium', label: 'Serum Sodium', display_value: '132 mEq/L', contribution: -0.18, impact: 'decreases_risk' },
      ],
      model_intercept: -0.15,
      baseline_intercept: -0.408,
      logit: 0.772,
      prediction_timestamp: '2026-11-27T03:00:00Z',
    },
  };

  const modules = [
    ['UnifiedLogin', '/src/UnifiedLogin.jsx', { onLogin: () => {}, onNavigateToRegister: () => {} }],
    ['DoctorRegister', '/src/DoctorRegister.jsx', { onNavigateToLogin: () => {}, onRegisterSuccess: () => {} }],
    ['DoctorOtpVerification', '/src/DoctorOtpVerification.jsx', { email: 'test@hospital.org', onVerifiedSuccess: () => {}, onNavigateToLogin: () => {} }],
    ['AdminDashboard', '/src/AdminDashboard.jsx', { onExitAdmin: () => {} }],
    ['AppLayout', '/src/layouts/AppLayout.jsx', { doctorUser: dummyDoctor, activePage: 'dashboard', onNavigate: () => {}, onLogout: () => {}, onUpdateDoctorUser: () => {}, children: React.createElement('div', null, 'Portal Child') }],
    ['DashboardHome', '/src/pages/DashboardHome.jsx', { doctorUser: dummyDoctor, onNavigate: () => {} }],
    ['DoctorDashboard', '/src/DoctorDashboard.jsx', { doctorUser: dummyDoctor, embedded: true, onLogout: () => {}, onPredictionSuccess: () => {} }],
    ['PredictionResultsPage', '/src/pages/PredictionResultsPage.jsx', { resultState: sampleResult, onBackToForm: () => {}, onNewAssessment: () => {}, onBackToDashboard: () => {} }],
    ['PatientAssessmentsPage', '/src/pages/PatientAssessmentsPage.jsx', { doctorUser: dummyDoctor, onNavigate: () => {}, onSelectForPrediction: () => {} }],
    ['ClinicalGuidePage', '/src/pages/ClinicalGuidePage.jsx', { onNavigate: () => {} }],
    ['PredictionHistoryPage', '/src/pages/PredictionHistoryPage.jsx', { doctorUser: dummyDoctor, onNavigate: () => {}, onSelectAssessment: () => {} }],
    ['HeartHealthCounsellingPage', '/src/pages/HeartHealthCounsellingPage.jsx', { onNavigate: () => {} }],
    ['DoctorProfilePhotoModal', '/src/components/DoctorProfilePhotoModal.jsx', { isOpen: true, onClose: () => {}, doctorUser: dummyDoctor }],
  ];

  const htmlByName = {};
  for (const [name, path, props] of modules) {
    try {
      const mod = await server.ssrLoadModule(path);
      const html = renderToString(React.createElement(mod.default, props));
      assert.ok(html && html.length > 0, `${name} rendered empty SSR output`);
      htmlByName[name] = html.replace(/<!--[\s\S]*?-->/g, '');
      console.log('SSR_OK:' + name);
    } catch (err) {
      console.error('SSR_ERR:' + name + ' => ' + (err && err.stack ? err.stack : err));
      throw err;
    }
  }

  // Spot checks across screens (stripping SSR comment placeholders)
  assert.ok(htmlByName.UnifiedLogin.includes('Sign In') && !htmlByName.UnifiedLogin.includes('Dual Machine Learning Architecture'), 'UnifiedLogin copy check failed');
  assert.ok(
    htmlByName.DashboardHome.includes('Enter Clinical Biomarkers')
    && htmlByName.DashboardHome.includes('Execute Risk Assessment')
    && htmlByName.DashboardHome.includes('Review Risk Estimates')
    && htmlByName.DashboardHome.includes('Understand Contributing Factors')
    && htmlByName.DashboardHome.includes('Patient Support and Guidance')
    && htmlByName.DashboardHome.includes('Biomarker Guide')
    && htmlByName.DashboardHome.includes('Average Predicted Risk'),
    'DashboardHome workflow cards / analytics check failed'
  );
  assert.ok(!htmlByName.DashboardHome.includes('Dual Model') && !htmlByName.DashboardHome.includes('Artificial Neural Network'), 'DashboardHome must not promote ANN/Dual Model');
  assert.ok(htmlByName.DoctorDashboard.includes('Generate Prediction') && htmlByName.DoctorDashboard.includes('Low Risk Sample') && htmlByName.DoctorDashboard.includes('High Risk Sample'), 'DoctorDashboard buttons check failed');
  assert.ok(htmlByName.PredictionResultsPage.includes('68.4%') && htmlByName.PredictionResultsPage.includes('PT-2026-P15'), 'PredictionResultsPage probability/ID check failed');
  assert.ok(htmlByName.PredictionResultsPage.includes('Dashboard') && htmlByName.PredictionResultsPage.includes('Back to Patient Form') && htmlByName.PredictionResultsPage.includes('New Assessment'), 'PredictionResultsPage nav buttons check failed');
  assert.ok(htmlByName.PredictionResultsPage.includes('Factors Influencing This Prediction') && htmlByName.PredictionResultsPage.includes('Inspect Logit Math'), 'PredictionResultsPage feature contrib chart check failed');
  assert.ok(htmlByName.ClinicalGuidePage.includes('Ejection Fraction') && htmlByName.ClinicalGuidePage.includes('Serum Creatinine'), 'ClinicalGuidePage content check failed');
  assert.ok(htmlByName.HeartHealthCounsellingPage.includes('Heart Health Counselling'), 'HeartHealthCounsellingPage title check failed');

  console.log('NODE_SSR_13_COMPONENTS_OK');
} finally {
  await server.close();
}
"""

    tmp = FRONTEND / ".phase15_ssr_check.mjs"
    tmp.write_text(node_script, encoding="utf-8")
    try:
        proc = subprocess.run(
            ["node", str(tmp)],
            cwd=str(FRONTEND),
            capture_output=True,
            text=True,
            timeout=90,
            encoding="utf-8",
        )
        out = (proc.stdout or "") + "\n" + (proc.stderr or "")
        check("SWR cache isolation & logout clear works in Node", "NODE_SWR_OK" in out, out.strip()[:250] if "NODE_SWR_OK" not in out else "Doctor A/B isolated + logout purge verified")
        check("All 13 redesigned React pages/layouts render cleanly in Vite SSR", proc.returncode == 0 and "NODE_SWR_OK" in out and "NODE_SSR_13_COMPONENTS_OK" in out,
              out.strip()[-900:] if (proc.returncode != 0 or "NODE_SSR_13_COMPONENTS_OK" not in out) else "All 13 redesigned React pages/layouts rendered cleanly in Vite SSR")
    finally:
        if tmp.exists():
            tmp.unlink()


if __name__ == "__main__":
    print("=== PHASE 15 FRONTEND & ARCHITECTURE VERIFICATION ===")
    test_package_and_tokens()
    test_bundle_assets()
    test_css_and_emoji_hygiene()
    test_ssr_and_swr_in_node()
    print(f"\nPhase 15 Summary: {RESULTS['passed']}/{RESULTS['passed'] + RESULTS['failed']} PASSED")
    sys.exit(0 if RESULTS["failed"] == 0 else 1)
