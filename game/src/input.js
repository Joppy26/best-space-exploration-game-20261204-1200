// Ember Reach — keyboard + mouse state, and the click-to-navigate target.
// The canvas converts screen clicks to world coordinates in main.js.
export class Input {
  constructor() {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
    this.navTarget = null; // { x, y, label } in world coordinates, or null
    this.anyKey = false;
  }

  attach(canvas) {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      this.keys.add(event.key.toLowerCase());
      this.anyKey = true;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouse.clickX = event.clientX - rect.left;
      this.mouse.clickY = event.clientY - rect.top;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  consumeClick() {
    const was = this.mouse.clicked;
    this.mouse.clicked = false;
    return was;
  }

  get thrustX() {
    let x = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    return x;
  }

  get thrustY() {
    let y = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    return y;
  }

  get brake() {
    return this.keys.has(' ');
  }

  get scanHeld() {
    return this.keys.has('e');
  }

  get confirm() {
    return this.keys.has('enter');
  }

  get restart() {
    return this.keys.has('r');
  }

  clearConfirm() {
    this.keys.delete('enter');
  }

  clearRestart() {
    this.keys.delete('r');
  }
}
