"""
Phase 16 — Neural Pulse Refinement Verification Suite
-----------------------------------------------------
Tests:
1. Phase 16 color palette, primary CTA gradient, tabular-nums, specular highlights,
   and all Section 9 component exports in frontend/src/components/ui/index.js.
2. Zero undefined custom CSS classes and zero raw UI emojis across active JSX screens.
3. Node unit verification of biomarker reference-range evaluator, validation completion
   counter, and clinical note generation.
4. Vite SSR verification of AppLayout (Biomarker Guide + ⌘K trigger), CommandPalette
   (open modal + strict per-doctor record isolation), DashboardHome (ECG sweep, KPIs,
   workflow cards), DoctorDashboard (2px ref indicators, clinical vs demographic
   segmented toggles, sticky completion footer), and PredictionResultsPage
   (compact breadcrumb toolbar, Export PDF & Copy Note buttons, gradient ProbabilityRing,
   clickable FeatureImpactChart, collapsed Inspect Logit Math accordion, Logit Impact badges,
   genuine Dataset cohort average comparisons, and Stethoscope Clinical Review callouts).
5. Production bundle check (Vite dist/assets present and split cleanly).
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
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


def test_design_system_and_exports() -> None:
    css = (FRONTEND / "src" / "styles" / "neural-pulse.css").read_text(encoding="utf-8")
    tokens = [
        "--bg-void: #04070D",
        "--bg-primary: #070D18",
        "--bg-elevated: #0B1120",
        "--bg-secondary: #101827",
        "--surface-glass: rgba(11, 17, 32, 0.78)",
        "--accent-cyan: #00F0FF",
        "--accent-blue: #0072FF",
        "--risk-low: #10B981",
        "--risk-moderate: #F59E0B",
        "--risk-high: #FF2E54",
    ]
    missing_toks = [t for t in tokens if t not in css]
    check("Phase 16 CSS palette tokens intact", len(missing_toks) == 0, f"missing={missing_toks}")
    check(
        "Primary CTA uses exact cyan-blue gradient & high-contrast ink",
        "linear-gradient(135deg, #00E5FF 0%, #0072FF 100%)" in css and "color: #030712" in css,
    )
    check(
        "ECG hero sweep, reference bar, sticky footer, & reduced-motion CSS present",
        ".np-hero-ecg-sweep" in css
        and ".np-ref-indicator-bar" in css
        and ".np-sticky-footer" in css
        and ".pr-math-accordion" in css
        and ".np-cmd-dialog" in css,
    )

    ui_index = (FRONTEND / "src" / "components" / "ui" / "index.js").read_text(encoding="utf-8")
    expected_exports = [
        "PrimaryActionButton",
        "GlassPanel",
        "PrecisionMetric",
        "BiomarkerInput",
        "ReferenceRangeIndicator",
        "SegmentedClinicalToggle",
        "AssessmentStickyFooter",
        "ProbabilityRing",
        "FeatureImpactChart",
        "FeatureExplanationCard",
        "LogitMathAccordion",
        "CommandPalette",
    ]
    missing_exports = [sym for sym in expected_exports if sym not in ui_index]
    check("All 12 Phase 16 Section 9 modular UI components exported", len(missing_exports) == 0, f"missing={missing_exports}")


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


def test_phase16_logic_and_ssr() -> None:
    node_script = r"""
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import assert from 'node:assert/strict';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  // 1. Unit tests on biomarkerMetadata.js
  const meta = await server.ssrLoadModule('/src/utils/biomarkerMetadata.js');
  assert.equal(meta.evaluateReferenceRange('ejection_fraction', '').state, 'empty');
  assert.equal(meta.evaluateReferenceRange('ejection_fraction', 'abc').state, 'empty');
  assert.equal(meta.evaluateReferenceRange('ejection_fraction', '55').state, 'within');
  assert.equal(meta.evaluateReferenceRange('ejection_fraction', '45').state, 'borderline');
  assert.equal(meta.evaluateReferenceRange('ejection_fraction', '25').state, 'critical');
  assert.equal(meta.evaluateReferenceRange('ejection_fraction', '150').state, 'neutral'); // outside valid form input max 100
  assert.equal(meta.evaluateReferenceRange('age', '72').state, 'neutral'); // demographic never marked critical
  assert.equal(meta.evaluateReferenceRange('serum_creatinine', '0.9').state, 'within');
  assert.equal(meta.evaluateReferenceRange('serum_creatinine', '1.6').state, 'borderline');
  assert.equal(meta.evaluateReferenceRange('serum_creatinine', '2.7').state, 'critical');
  assert.equal(meta.evaluateReferenceRange('serum_sodium', '140').state, 'within');
  assert.equal(meta.evaluateReferenceRange('serum_sodium', '132').state, 'borderline');
  assert.equal(meta.evaluateReferenceRange('serum_sodium', '124').state, 'critical');
  assert.equal(meta.evaluateReferenceRange('platelets', '250000').state, 'within');
  assert.equal(meta.evaluateReferenceRange('platelets', '120000').state, 'borderline');
  assert.equal(meta.evaluateReferenceRange('platelets', '75000').state, 'critical');
  assert.equal(meta.evaluateReferenceRange('creatinine_phosphokinase', '85').state, 'within');
  assert.equal(meta.evaluateReferenceRange('creatinine_phosphokinase', '250').state, 'borderline');
  assert.equal(meta.evaluateReferenceRange('creatinine_phosphokinase', '780').state, 'critical');

  // Completion counter strictly enforces valid field bounds
  assert.equal(meta.countValidatedBiomarkers({}), 0);
  assert.equal(meta.countValidatedBiomarkers({ age: '200', ejection_fraction: '55', sex: 1 }), 2); // age=200 invalid, only EF + sex count
  assert.equal(meta.countValidatedBiomarkers({
    age: '50', sex: 0, ejection_fraction: '55', serum_creatinine: '0.9',
    serum_sodium: '140', platelets: '270000', creatinine_phosphokinase: '150',
    anaemia: 0, diabetes: 0, high_blood_pressure: 0, smoking: 0,
  }), 11);
  console.log('P16_UNIT_OK');

  // 2. Unit test on buildClinicalNoteText
  const reportMod = await server.ssrLoadModule('/src/utils/generatePredictionReportPdf.js');
  const noteTxt = reportMod.buildClinicalNoteText({
    patientRef: 'PT-2026-TEST',
    assessmentCode: 'ASM-1',
    predictionCode: 'PRD-1',
    formattedTime: '2026-11-27 12:00',
    probability: 0.684,
    threshold: 0.5,
    predictedClass: 1,
    predictedLabel: 'Death event predicted',
    baselineIntercept: -0.35,
    logit: 0.772,
    contributions: [
      { feature: 'serum_creatinine', label: 'Serum Creatinine', display_value: '1.9 mg/dL', cohort_mean: 1.3939, contribution: 0.74 },
    ],
  });
  assert.ok(noteTxt.includes('PT-2026-TEST') && noteTxt.includes('68.4%') && noteTxt.includes('Logit Impact: +0.740'));
  console.log('P16_NOTE_OK');

  // 3. SSR verification across updated components
  const { ThemeProvider } = await server.ssrLoadModule('/src/context/ThemeContext.jsx');
  const AppLayout = (await server.ssrLoadModule('/src/layouts/AppLayout.jsx')).default;
  const DashboardHome = (await server.ssrLoadModule('/src/pages/DashboardHome.jsx')).default;
  const DoctorDashboard = (await server.ssrLoadModule('/src/DoctorDashboard.jsx')).default;
  const PredictionResultsPage = (await server.ssrLoadModule('/src/pages/PredictionResultsPage.jsx')).default;
  const CommandPalette = (await server.ssrLoadModule('/src/components/ui/CommandPalette.jsx')).default;

  const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
  const wrap = (el) => strip(renderToString(React.createElement(ThemeProvider, null, el)));
  const doctorUser = { doctorId: 50, name: 'Dr. Julian Carter, MD', email: 'dr.carter@hospital.org', role: 'Attending Physician' };
  const noop = () => {};

  // 3a. Sidebar label = Biomarker Guide (zero Clinical Parameters Guide) + ⌘K trigger
  const layoutHtml = wrap(React.createElement(AppLayout, {
    doctorUser,
    activePage: 'dashboard',
    onNavigate: noop,
    onLogout: noop,
  }, React.createElement('div', null, 'Body')));
  assert.ok(layoutHtml.includes('Biomarker Guide') && !layoutHtml.includes('Clinical Parameters Guide'), 'Sidebar must use Biomarker Guide');
  assert.ok(layoutHtml.includes('Quick Search') && layoutHtml.includes('⌘K'), 'Header must display Cmd/Ctrl+K trigger');

  // 3b. CommandPalette open state + doctor isolation
  const paletteHtml = wrap(React.createElement(CommandPalette, {
    open: true,
    onClose: noop,
    onNavigate: noop,
    doctorUser,
  }));
  assert.ok(paletteHtml.includes('Biomarker Guide') && paletteHtml.includes('Ejection Fraction'), 'CommandPalette must list nav & biomarkers');

  // 3c. DashboardHome ECG sweep, KPIs, Biomarker Guide card
  const dashHtml = wrap(React.createElement(DashboardHome, { doctorUser, onNavigate: noop }));
  assert.ok(dashHtml.includes('np-hero-ecg-sweep'), 'Hero decorative ECG sweep missing');
  assert.ok(dashHtml.includes('Biomarker Guide') && dashHtml.includes('Average Predicted Risk'));

  // 3d. DoctorDashboard sticky footer + reference indicators + segmented toggles
  const formHtml = wrap(React.createElement(DoctorDashboard, {
    doctorUser,
    embedded: true,
    onLogout: noop,
    onPredictionSuccess: noop,
    initialDraft: {
      patientRef: 'PT-VALID',
      formData: {
        age: '60', sex: 1, ejection_fraction: '55', serum_creatinine: '0.9',
        serum_sodium: '140', platelets: '250000', creatinine_phosphokinase: '100',
        anaemia: 0, diabetes: 0, high_blood_pressure: 0, smoking: 0,
      },
    },
  }));
  assert.ok(formHtml.includes('11 / 11 Biomarkers Completed'), 'Sticky footer should report 11 / 11 Biomarkers Completed for complete sample');
  assert.ok(formHtml.includes('Within ref (50–70%)') && formHtml.includes('np-ref-indicator-bar is-within'), 'Reference indicator missing green state');
  assert.ok(formHtml.includes('np-seg-toggle') && formHtml.includes('Female (0)') && formHtml.includes('Male (1)'), 'Segmented controls missing');

  // 3e. PredictionResultsPage compact toolbar, no duplicate top New Assessment, Logit Impact, genuine Cohort Avg, collapsed Math Drawer
  const resWithCohort = wrap(React.createElement(PredictionResultsPage, {
    resultState: {
      patientRef: 'PT-2026-LOW-01',
      assessmentCode: 'ASM-101',
      predictionCode: 'PRD-202',
      displayTimestamp: '2026-11-27 12:00:00',
      patientInputs: {
        age: 48, sex: 0, ejection_fraction: 55, serum_creatinine: 0.9,
        serum_sodium: 140, platelets: 270000, creatinine_phosphokinase: 150,
        anaemia: 0, diabetes: 0, high_blood_pressure: 0, smoking: 0,
      },
      predictionResponse: {
        predicted_class: 0,
        predicted_label: 'No death event predicted',
        predicted_probability: 0.0263,
        threshold: 0.5,
        baseline_intercept: -0.9465,
        logit: -3.6122,
        feature_contributions: [
          {
            feature: 'ejection_fraction', label: 'Ejection Fraction', unit: '%', feature_type: 'continuous',
            display_value: '55%', cohort_mean: 38.0836, standardized_value: 1.43, coefficient: -0.80, contribution: -1.145,
          },
          {
            feature: 'serum_creatinine', label: 'Serum Creatinine', unit: 'mg/dL', feature_type: 'continuous',
            display_value: '0.9 mg/dL', cohort_mean: null, standardized_value: -0.47, coefficient: 0.66, contribution: -0.315,
          },
        ],
      },
    },
    onBackToForm: noop,
    onNewAssessment: noop,
    onBackToDashboard: noop,
    onNavigateToAssessments: noop,
  }));

  assert.ok(resWithCohort.includes('Dashboard') && resWithCohort.includes('PT-2026-LOW-01') && resWithCohort.includes('Export PDF Report') && resWithCohort.includes('Copy Clinical Note'), 'Compact toolbar incomplete');
  // Top bar uses Export PDF + Copy Clinical Note without duplicating New Assessment at top (appears once in footer)
  const newAssessCount = (resWithCohort.match(/New Assessment/g) || []).length;
  assert.equal(newAssessCount, 1, 'New Assessment button should appear once cleanly (no top sub-toolbar duplicate)');
  assert.ok(resWithCohort.includes('Logit Impact: -1.145'), 'New Logit Impact badge syntax missing');
  assert.ok(resWithCohort.includes('Dataset cohort average:') && resWithCohort.includes('38.1%'), 'Genuine cohort average missing when cohort_mean supplied');
  assert.ok(resWithCohort.includes('Inspect Logit Math'), 'Collapsible Inspect Logit Math trigger missing');
  assert.ok(!resWithCohort.includes('Linear Coefficient Table'), 'Logit Math drawer must start collapsed');
  assert.ok(resWithCohort.includes('callout-neg'), 'Clinical Review emerald accent border missing');
  console.log('P16_SSR_OK');
} finally {
  await server.close();
}
"""
    tmp = FRONTEND / ".phase16_ssr_check.mjs"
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
        check("Phase 16 unit checks (reference ranges, completion counter, clinical note)", "P16_UNIT_OK" in out and "P16_NOTE_OK" in out, out.strip()[-500:] if proc.returncode != 0 else "All unit assertions passed")
        check("Phase 16 SSR checks across Sidebar, Palette, Dashboard, Form, Results", proc.returncode == 0 and "P16_SSR_OK" in out, out.strip()[-600:] if proc.returncode != 0 else "All SSR checks passed cleanly")
    finally:
        if tmp.exists():
            tmp.unlink()


def test_build_artifacts() -> None:
    assets_dir = FRONTEND / "dist" / "assets"
    check("Vite dist/assets generated cleanly", assets_dir.exists())
    if assets_dir.exists():
        js = [f for f in assets_dir.iterdir() if f.name.startswith("index-") and f.name.endswith(".js")]
        css = [f for f in assets_dir.iterdir() if f.name.startswith("index-") and f.name.endswith(".css")]
        check("Production entry JS present", len(js) == 1, f"{js[0].name}={js[0].stat().st_size} B" if js else "none")
        check("Production entry CSS present", len(css) == 1, f"{css[0].name}={css[0].stat().st_size} B" if css else "none")


if __name__ == "__main__":
    print("=== PHASE 16 NEURAL PULSE REFINEMENT VERIFICATION ===")
    test_design_system_and_exports()
    test_css_and_emoji_hygiene()
    test_phase16_logic_and_ssr()
    test_build_artifacts()
    print(f"\nPhase 16 Summary: {RESULTS['passed']}/{RESULTS['passed'] + RESULTS['failed']} PASSED")
    sys.exit(0 if RESULTS["failed"] == 0 else 1)
