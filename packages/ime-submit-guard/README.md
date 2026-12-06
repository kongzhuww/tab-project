# ime-submit-guard

Zero-dependency TypeScript utility that prevents accidental form/chat submission when committing text with CJK Input Method Editors (IME) across Chromium, WebKit/Safari, and Firefox.

## Why?

On macOS WebKit and several CJK IMEs, pressing `Enter` to commit raw English text during composition dispatches `compositionend` right before a non-composing `keydown(Enter)` (`isComposing === false`, `keyCode === 13`). Naive `if (e.isComposing) return` checks fail and submit the form prematurely.

At the same time, if the user selected a Chinese/Japanese candidate using `Space` or `Digit1..9`, an intentional `Enter` 20ms later *should* submit normally.

`ime-submit-guard` handles both cases cleanly:
- **Post-composition cooldown** (default `100ms`) after non-selection `compositionend`.
- **Instant pass-through** when composition ended via candidate selection keys (`Space`, `Digit1..9`, `Numpad1..9`).
- **Document-level capture tracker** (`ensureImeDocumentTracker`) or **isolated per-input guard** (`createImeGuard`).
- **Modifier modes**: plain `Enter` (`Shift+Enter` ignored), `allowCtrlOrMeta`, or `requireCtrlOrMeta`.

## Installation

```bash
npm install ime-submit-guard
```

## Quick Start

### 1. Drop-in handler (`onImeEnter` / `shouldSubmitOnEnter`)

```ts
import { onImeEnter, shouldSubmitOnEnter } from "ime-submit-guard";

input.addEventListener("keydown", (event) => {
  onImeEnter(event, () => {
    submitMessage();
  });
});

// Or require Ctrl/Cmd + Enter:
textarea.addEventListener("keydown", (event) => {
  if (shouldSubmitOnEnter(event, { requireCtrlOrMeta: true })) {
    event.preventDefault();
    submitMessage();
  }
});
```

### 2. Controlled / Headless Guard (`createImeGuard`)

```ts
import { createImeGuard } from "ime-submit-guard";

const guard = createImeGuard({ cooldownMs: 100 });

el.addEventListener("compositionstart", () => guard.onCompositionStart());
el.addEventListener("compositionend", () => guard.onCompositionEnd());
el.addEventListener("blur", () => guard.onBlur());
el.addEventListener("keydown", (e) => {
  guard.onKeyDown(e);
  if (guard.shouldSubmitOnEnter(e)) {
    e.preventDefault();
    submitMessage();
  }
});
```

## License

MIT © 2026 kongzhuww
