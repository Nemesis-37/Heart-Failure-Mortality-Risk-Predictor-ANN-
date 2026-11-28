<!-- Updated for CardioPredict Neural Pulse Design System -->
# Project Design Context — CardioPredict (Neural Pulse)

## Project
- Name: CardioPredict — Heart Failure Mortality Risk Predictor
- Product type: Clinical Decision-Support & Mortality Risk Analytics SaaS
- Stack: React 18, Vite 6, Tailwind CSS v4, TypeScript + JSX interop, `motion/react`, `lucide-react`
- Color mode: Dual (`dark` obsidian `#04070D` primary + `light` Clinical Frost `#F2F6FC`)
- Density: Clinical-balanced (8pt/4pt spacing grid)

## Design Rules
- Functional floating surfaces (`.np-sidebar`, `.np-top-header`, `.np-cmd-dialog`, `.np-sticky-footer`, modals) use frosted glass (`--surface-glass`); dense clinical content cards use crisp standard materials (`--surface-card-content`).
- Risk colors (`--risk-low`, `--risk-moderate`, `--risk-high`) are strictly reserved for clinical triage & risk states paired with non-color icon/text badges.
- All foreground text & interactive UI meet WCAG 2.1 AA (`>= 4.5:1` small text, `>= 3:1` UI borders/large display).
- Production ML inference uses Logistic Regression at a `0.50` threshold over 11 clinical parameters (`time` excluded).
