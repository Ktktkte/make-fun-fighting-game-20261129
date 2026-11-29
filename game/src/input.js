// Ember Clash — keyboard input. Tracks held keys and one-frame presses
// (edge detection) so an attack fires once per key press, not every frame.

export function createInput() {
  const held = new Set();
  const pressed = new Set();

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    // Keep the page from scrolling on arrows / space while fighting.
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    isHeld(code) { return held.has(code); },
    wasPressed(code) { return pressed.has(code); },
    // Call once per frame, after the engine has read the presses.
    endFrame() { pressed.clear(); },
  };
}
