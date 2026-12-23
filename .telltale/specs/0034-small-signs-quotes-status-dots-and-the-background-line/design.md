# Spec 0034 — Small signs: quotes, status dots and the background line

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (1A, 2A, 3A; page "0034 · P1 Small signs"); P2 built, reviewed and run live
- **Scope:** Where a quote's bar stands, the size of the status dots in the
  sidebar and its hover cards, and the background line without its dot.
- **Related:** spec 0005 row 7 (status dots), spec 0032 rows 3 and 4 (where a
  running line's words start, the background line's dot), spec 0020 (the line).

---

## 1. Summary

A quote's bar stays on the text's edge (row 1). Status dots are 6px everywhere (row
2). The background line has no sign: its gradient says that something runs, and its
words start where the text does (row 3).

## 2. Motivation

Owner, 2026-12-23, with screenshots: the reference moves a quote's bar in, ours
stands on the text's edge; the reference's status dots look smaller; and the
blinking dot of the background line distracts, the gradient is enough.

## 3. Current state

- **Quotes:** a 4px bar on the text's edge and 16px to the words, in replies,
  messages and the input field's preview. Measured on the owner's screenshots,
  the reference's bar stands 7px further in, with 14px to the words.
- **Dots:** 7px in every state (styles.css, "One solid 7px dot"). The reference's
  measures 5.5 to 6px.
- **Background line:** a 7px grey dot that pulses, 10px, then the words with the
  gradient (BackgroundLine.module.css in the session-panel copy).

## 4. Goals / Non-goals

**Goals**

- One left edge for lines that belong together.

**Non-goals**

- The animations of the running lines (spec 0032).

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options are on the
canvas; the picks are the rows.

## 6. Phasing

- **P1 — Canvas.**
- **P2 — Build.**
