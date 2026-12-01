// Lumen Harvest — keyboard and mouse input. Tracks held keys, the mouse
// position over the canvas, and edge-triggered presses (R, P, M, Space).
// Movement and firing read from this state every frame, so controls
// answer in the same frame the player presses them.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed since the last frame's poll
    this.mouseX = null;
    this.mouseY = null;
    this.mouseDown = false;
    this.mouseClicked = false;
    this._onKeyDown = (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    };
    this._onKeyUp = (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(key);
    };
    this._onMouseMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    };
    this._onMouseDown = (event) => {
      if (event.button !== 0) return;
      this.mouseDown = true;
      this.mouseClicked = true;
      this._onMouseMove(event);
    };
    this._onMouseUp = (event) => {
      if (event.button !== 0) return;
      this.mouseDown = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  isDown(...keys) {
    return keys.some((k) => this.keys.has(k));
  }

  // True once, on the frame after the key went down; consumed by endFrame.
  wasPressed(...keys) {
    return keys.some((k) => this.pressed.has(k));
  }

  wasClicked() {
    return this.mouseClicked;
  }

  // Steering: -1/0/1 on each axis from arrows or WASD.
  steerX() {
    const left = this.isDown('ArrowLeft', 'a') ? 1 : 0;
    const right = this.isDown('ArrowRight', 'd') ? 1 : 0;
    return right - left;
  }

  steerY() {
    const up = this.isDown('ArrowUp', 'w') ? 1 : 0;
    const down = this.isDown('ArrowDown', 's') ? 1 : 0;
    return down - up;
  }

  firing() {
    return this.isDown(' ') || this.mouseDown;
  }

  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
  }
}
