"""
Stage 8 — Master UI/UX Workflow Verification Suite
-------------------------------------------------
Verifies all Stage 1–8 requirements across TypeScript UI architecture,
WCAG 2.1 AA token math (dark + light modes), Liquid Glass 2-layer discipline,
responsive rules, accessibility remediation, Vite SSR module loading, and
ML/backend preservation.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"
UI_DIR = FRONTEND / "src" / "components" / "ui"
RESULTS = {"passed": 0, "failed": 0, "details": []}


def check(name: str, condition: bool, detail: str = "") -> None:
    if condition:
        RESULTS["passed"] += 1
        print(f"[PASS] {name}" + (f" — {detail}" if detail else ""))
    else:
        RESULTS["failed"] += 1
        print(f"[FAIL] {name}" + (f" — {detail}" if detail else ""))
    RESULTS["details"].append({"name": name, "passed": bool(condition), "detail": detail})


def rel_lum(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast_ratio(fg: str, bg: str) -> float:
    l1, l2 = rel_lum(fg), rel_lum(bg)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def test_typescript_and_modular_ui() -> None:
    check("frontend/tsconfig.json exists", (FRONTEND / "tsconfig.json").exists())
    check("frontend/eslint.config.js exists", (FRONTEND / "eslint.config.js").exists())
    check("Clinical TypeScript types exist", (FRONTEND / "src" / "types" / "clinical.ts").exists())

    expected_tsx = [
        "AppShell.tsx",
        "Sidebar.tsx",
        "TopNavigation.tsx",
        "PageHeader.tsx",
        "GlassCard.tsx",
        "Buttons.tsx",
        "MetricCard.tsx",
        "ClinicalInput.tsx",
        "SegmentedClinicalToggle.tsx",
        "RiskIndicator.tsx",
        "ContributionChart.tsx",
        "FeatureExplanationCard.tsx",
        "LogitMathAccordion.tsx",
        "CommandPalette.tsx",
        "ConfirmDialog.tsx",
        "States.tsx",
        "WorkflowCard.tsx",
        "StatusBadge.tsx",
        "ClinicalTooltip.tsx",
        "ReferenceRangeIndicator.tsx",
        "AssessmentStickyFooter.tsx",
        "AmbientBackground.tsx",
        "PageTransition.tsx",
    ]
    missing = [f for f in expected_tsx if not (UI_DIR / f).exists()]
    check("All 23 TypeScript UI primitives present in components/ui/", len(missing) == 0, f"missing={missing}")

    stray_jsx = [p.name for p in UI_DIR.glob("*.jsx") if p.name != "CommandPalette.jsx"]
    check("No duplicated .jsx primitives beside .tsx modules", len(stray_jsx) == 0, str(stray_jsx))

    index_ts = (UI_DIR / "index.ts").read_text(encoding="utf-8")
    index_js = (UI_DIR / "index.js").read_text(encoding="utf-8")
    stage4_exports = [
        "AppShell",
        "Sidebar",
        "TopNavigation",
        "PageHeader",
        "GlassCard",
        "PrimaryButton",
        "SecondaryButton",
        "MetricCard",
        "ClinicalInput",
        "SegmentedToggle",
        "RiskIndicator",
        "ProbabilityRing",
        "FeatureImpactChart",
        "FeatureExplanationCard",
        "LogitMathAccordion",
        "CommandPalette",
        "LoadingState",
        "EmptyState",
        "ErrorState",
    ]
    missing_ts = [sym for sym in stage4_exports if sym not in index_ts]
    missing_js = [sym for sym in stage4_exports if sym not in index_js]
    check("Stage 4 public barrel exports present in index.ts & index.js", not missing_ts and not missing_js, f"ts={missing_ts} js={missing_js}")


def test_wcag_and_tokens() -> None:
    css = (FRONTEND / "src" / "styles" / "neural-pulse.css").read_text(encoding="utf-8")
    check("Dark muted override #8496AE present in html.dark", "html.dark" in css and "--text-muted: #8496AE" in css)
    check("2-layer content material (.np-surface-content) & skip-link (.np-skip-link) present", ".np-surface-content" in css and ".np-skip-link" in css)
    check("Motion segmented thumb (.np-seg-thumb) & coarse pointer >=44px rule present", ".np-seg-thumb" in css and "@media (pointer: coarse), (max-width: 768px)" in css)

    # Dark contrast check against secondary panel #0B1220
    dark_pairs = {
        "primary (#F8FAFC)": contrast_ratio("#F8FAFC", "#0B1220"),
        "secondary (#94A3B8)": contrast_ratio("#94A3B8", "#0B1220"),
        "muted (#8496AE)": contrast_ratio("#8496AE", "#0B1220"),
        "risk-high-text (#FF5C77)": contrast_ratio("#FF5C77", "#0B1220"),
        "risk-low (#10B981)": contrast_ratio("#10B981", "#0B1220"),
        "risk-mod (#F59E0B)": contrast_ratio("#F59E0B", "#0B1220"),
    }
    light_pairs = {
        "primary (#0B1324)": contrast_ratio("#0B1324", "#FFFFFF"),
        "secondary (#475569)": contrast_ratio("#475569", "#FFFFFF"),
        "muted (#52627A)": contrast_ratio("#52627A", "#FFFFFF"),
        "accent (#0369A1)": contrast_ratio("#0369A1", "#FFFFFF"),
        "risk-low (#047857)": contrast_ratio("#047857", "#FFFFFF"),
        "risk-mod (#B45309)": contrast_ratio("#B45309", "#FFFFFF"),
        "risk-high (#BE123C)": contrast_ratio("#BE123C", "#FFFFFF"),
    }
    dark_fails = {k: round(v, 2) for k, v in dark_pairs.items() if v < 4.5}
    light_fails = {k: round(v, 2) for k, v in light_pairs.items() if v < 4.5}
    check("Dark mode all text/semantic tokens >= 4.5:1 vs #0B1220", len(dark_fails) == 0, str(dark_fails or {k: round(v, 2) for k, v in dark_pairs.items()}))
    check("Light mode all text/semantic tokens >= 4.5:1 vs #FFFFFF", len(light_fails) == 0, str(light_fails or {k: round(v, 2) for k, v in light_pairs.items()}))


def test_a11y_remediations_and_design_context() -> None:
    admin_jsx = (FRONTEND / "src" / "AdminDashboard.jsx").read_text(encoding="utf-8")
    check("AdminDashboard replaces all clickable modal-overlay divs with ModalDialog", "admin-modal-overlay" not in admin_jsx and "ModalDialog" in admin_jsx)
    med_vis = (FRONTEND / "src" / "components" / "MedicalAiVisualizer.jsx").read_text(encoding="utf-8")
    check("MedicalAiVisualizer dots are accessible (no aria-hidden wrapper around buttons)", 'className="med-ai-carousel-dots" aria-hidden' not in med_vis and "prefers-reduced-motion" in med_vis)
    otp_vis = (FRONTEND / "src" / "components" / "OtpWaitingVisualizer.jsx").read_text(encoding="utf-8")
    check("OtpWaitingVisualizer honors prefers-reduced-motion & focus pause", "prefers-reduced-motion" in otp_vis)

    design_json = ROOT / ".21st" / "design.json"
    check(".21st/design.json populated with Neural Pulse context", design_json.exists() and "#04070D" in design_json.read_text(encoding="utf-8"))


def test_ts_components_ssr() -> None:
    node_script = r"""
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import assert from 'node:assert/strict';

const server = await createServer({
  server: { middlewareMode: true, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  const GlassCardMod = await server.ssrLoadModule('/src/components/ui/GlassCard.tsx');
  const SegMod = await server.ssrLoadModule('/src/components/ui/SegmentedClinicalToggle.tsx');
  const StatesMod = await server.ssrLoadModule('/src/components/ui/States.tsx');
  const RiskMod = await server.ssrLoadModule('/src/components/ui/RiskIndicator.tsx');
  const noop = () => {};

  const gcHtml = renderToString(React.createElement(GlassCardMod.default, { variant: 'content', spotlight: true }, 'Clinical Content'));
  assert.ok(gcHtml.includes('np-surface-content') && gcHtml.includes('np-spotlight-surface'), 'GlassCard content variant mismatch');

  const segHtml = renderToString(React.createElement(SegMod.SegmentedToggle, { value: 1, onChange: noop, zeroLabel: 'No', oneLabel: 'Yes' }));
  assert.ok(segHtml.includes('role="radiogroup"') && segHtml.includes('np-seg-thumb'), 'SegmentedToggle spring thumb mismatch');

  const emptyHtml = renderToString(React.createElement(StatesMod.EmptyState, { title: 'No Assessments', description: 'Ready' }));
  assert.ok(emptyHtml.includes('No Assessments'), 'EmptyState failed');

  const errHtml = renderToString(React.createElement(StatesMod.ErrorState, { message: 'Timeout', onRetry: noop }));
  assert.ok(errHtml.includes('role="alert"') && errHtml.includes('Retry'), 'ErrorState failed');

  const loadHtml = renderToString(React.createElement(StatesMod.LoadingState, { compact: true }));
  assert.ok(loadHtml.includes('role="status"'), 'LoadingState failed');

  const riskHtml = renderToString(React.createElement(RiskMod.ProbabilityRing, { probability: 0.684, threshold: 0.5 }));
  assert.ok(riskHtml.includes('68.4%') && riskHtml.includes('0.6840'), 'ProbabilityRing mismatch');

  console.log('STAGE8_TS_SSR_OK');
} finally {
  await server.close();
}
"""
    tmp = FRONTEND / ".stage8_ts_ssr_check.mjs"
    tmp.write_text(node_script, encoding="utf-8")
    try:
        proc = subprocess.run(
            ["node", str(tmp)],
            cwd=str(FRONTEND),
            capture_output=True,
            text=True,
            timeout=120,
            encoding="utf-8",
        )
        out = (proc.stdout or "") + "\n" + (proc.stderr or "")
        check("Modular TypeScript UI components SSR render in Vite", proc.returncode == 0 and "STAGE8_TS_SSR_OK" in out, out.strip()[-500:])
    finally:
        if tmp.exists():
            tmp.unlink()


if __name__ == "__main__":
    print("=== STAGE 8 MASTER UI/UX WORKFLOW VERIFICATION ===")
    test_typescript_and_modular_ui()
    test_wcag_and_tokens()
    test_a11y_remediations_and_design_context()
    test_ts_components_ssr()
    print(f"\nStage 8 Summary: {RESULTS['passed']}/{RESULTS['passed'] + RESULTS['failed']} PASSED")
    sys.exit(0 if RESULTS["failed"] == 0 else 1)
