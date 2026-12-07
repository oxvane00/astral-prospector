// Keyboard + mouse input. Clicking space sets an autopilot waypoint;
// the ship steers itself there until the pilot takes the stick again.

export const Input = {
  keys: {},
  mouse: { x: 0, y: 0, worldX: 0, worldY: 0, clicked: false, clickX: 0, clickY: 0 },
  waypoint: null, // {x, y} in world space, or null

  init(canvas, onAction) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        this.keys[e.key.toLowerCase()] = true;
        if (onAction) onAction(e.key.toLowerCase());
      }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.clickX = e.clientX - r.left;
      this.mouse.clickY = e.clientY - r.top;
      this.mouse.clicked = true;
    });
    window.addEventListener('blur', () => { this.keys = {}; });
  },

  get up() { return this.keys['w'] || this.keys['arrowup']; },
  get down() { return this.keys['s'] || this.keys['arrowdown']; },
  get left() { return this.keys['a'] || this.keys['arrowleft']; },
  get right() { return this.keys['d'] || this.keys['arrowright']; },
  get interact() { return this.keys['e']; },

  consumeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickX, y: this.mouse.clickY };
  },
};
