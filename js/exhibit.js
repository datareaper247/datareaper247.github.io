// The parts of an exhibit that a live drawing talks to: its buttons and its
// one-line status.

/** Wires the exhibit's `data-act` buttons and shows the row they sit in. */
export function bindActions(exhibit, actions) {
  const controls = exhibit.querySelector('.controls');
  if (!controls) return {};
  const buttons = {};
  for (const button of controls.querySelectorAll('button[data-act]')) {
    const action = actions[button.dataset.act];
    if (!action) continue;
    button.addEventListener('click', action);
    buttons[button.dataset.act] = button;
  }
  controls.hidden = false;
  return buttons;
}

// How long a sentence a visitor asked for stays before narration replaces it.
const HOLD_MS = 2600;

/**
 * The status line. `say(text)` is running narration, which screen readers are
 * spared; `say(text, true)` answers a button press and is read aloud.
 */
export function createStatus(exhibit) {
  const line = exhibit.querySelector('.say');
  let answeredAt = -Infinity;
  return (text, answer = false) => {
    if (answer) answeredAt = performance.now();
    else if (performance.now() - answeredAt < HOLD_MS) return false;
    if (line && line.textContent !== text) {
      line.setAttribute('aria-live', answer ? 'polite' : 'off');
      line.textContent = text;
    }
    return true;
  };
}
