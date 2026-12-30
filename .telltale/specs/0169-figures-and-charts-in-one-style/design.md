# Spec 0169 — Figures and charts in one style

- **Status:** Accepted 2026-12-30 — the owner picked 1A, and 2A without its chart, on the canvas "Figures and charts of Hookah Harness".
- **Scope:** every figure, bar, meter, ring, row of steps and chart that Hookah Harness draws or restyles: the pages of Projects, Providers, the ring at the input field and its card, interactive replies, Context Insights.
- **Related:** 0009 rows 3 to 7, 10; 0031 row 4; 0128 rows 17, 23, 50; 0158 rows 15, 19; 0162 rows 5, 7; 0163 rows 14, 43, 46; 0167 rows 3, 4.

---

## 1. Summary

One figure, one track, one blue and one shape of mark: a rounded capsule. The start screen of Projects shows its figures as numbers only.

## 2. Motivation

The owner, 2026-12-30: "For all custom components we add including charts and so on - can we make a canvas to polish them for coherent UI, because at the moment they look far from coherency in terms of design (from color point of view they are consistent more or less)". Then, on the canvas: "1A, 2A but without chart (only numbers)".

## 3. Current state (verified 2026-12-30)

- Figures have five sizes: 18, 22, 24 and 26px, and 17px on a phone. Their labels have 12 or 13px, the words beside them 12 or 13px.
- Bars have corners of 2, 3 and 4px, cells of the heatmap 5px, the squares of the checks 3px.
- What is not filled has three greys: 7% of the ink, dsh's border-l2 and border-l3.
- Data is #2a7bdc in Projects and Providers, and the links' blue in replies (#2563eb light, #78a9ee dark). The heatmap is clay.
- The ring of Providers is 13px with a line of 1.9, that of the context 16px with a line of 2 and grey.

## 4. Goals / Non-goals

**Goals**

- A figure or a mark looks the same wherever it stands, in both themes and on a phone.

**Non-goals**

- New figures, or another choice of what is shown, apart from the bars of the start screen.
- The drawings of dsh-context itself: its markup stays its own (0009 row 1), so what CSS cannot reach keeps its form.
- dsh's own small signs, such as a working row's icon.

## 5. Design

The three shared colours are variables: in the kit for the plugins that stand without the look, and in the look's tokens. Everything else is a change in place of the styles that exist; no component is added. The rows are in [decisions.yaml](decisions.yaml).

## 6. Tests

The marks a week, a reply's columns and the start screen draw are tested without a browser. The pages are looked at on the trial dsh in both themes and at phone width.

## 7. Alternatives rejected

- **1B, blocks:** the easiest to compare, and the heaviest.
- **1C, lines and dots:** the lightest, but a week as a line hides its single days.
- **2B, the week in full on the start screen:** twice the height. **2C:** the same numbers without a panel.

## 8. Risks

- dsh-context may rename a class; that part then falls back to its own look, as 0009 says.

## 9. Decisions

In [decisions.yaml](decisions.yaml).
