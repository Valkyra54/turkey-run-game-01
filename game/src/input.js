// GOBBLE RUSH — input. One job: turn keyboard and mouse into a small,
// testable state object. No game logic lives here.
export const Input = {
  left: false,
  right: false,
  forward: false, // W / Up: run a little faster
  back: false,    // S / Down: crouch, slow, hard to spot
  jump: false,    // Space: jump / flap (edge-triggered by the game)
  jumpPressed: false,
  sprint: false,  // Shift: sprint while stamina lasts
  mouseX: 0,      // -1..1, nudges the chase camera
  mouseY: 0,
  anyKey: false,

  _down: new Set(),

  init() {
    const keys = {
      KeyA: 'left', ArrowLeft: 'left',
      KeyD: 'right', ArrowRight: 'right',
      KeyW: 'forward', ArrowUp: 'forward',
      KeyS: 'back', ArrowDown: 'back',
      ShiftLeft: 'sprint', ShiftRight: 'sprint',
    };
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        if (!e.repeat) { this.jumpPressed = true; this.jump = true; }
        e.preventDefault();
        this.anyKey = true;
        return;
      }
      const field = keys[e.code];
      if (field) { this[field] = true; this._down.add(e.code); this.anyKey = true; e.preventDefault(); }
      if (e.code === 'Enter') this.anyKey = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') { this.jump = false; return; }
      const field = keys[e.code];
      if (!field) return;
      this._down.delete(e.code);
      // Recompute the field from whatever keys are still held (e.g. A held
      // while D is released keeps steering left).
      this[field] = [...this._down].some((c) => keys[c] === field);
    });
    window.addEventListener('mousemove', (e) => {
      this.mouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.mouseY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    });
    window.addEventListener('blur', () => this.reset());
  },

  consumeJump() {
    const pressed = this.jumpPressed;
    this.jumpPressed = false;
    return pressed;
  },

  reset() {
    this.left = this.right = this.forward = this.back = this.sprint = false;
    this.jump = this.jumpPressed = false;
    this._down.clear();
  },
};
