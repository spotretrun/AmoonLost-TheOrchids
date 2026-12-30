export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.analog = { x: 0, y: 0, active: false, pointerId: null };
    this.actions = {
      jump: false,
      jumpPressed: false,
      punch: false,
      punchPressed: false,
      dash: false,
      dashPressed: false,
      dashReleased: false,
      crouch: false,
    };
    this.dashHoldKey = false;
    this.dashHoldBtn = false;
    this.keys = new Set();
    this._bindKeyboard();
    this._bindAnalog();
    this._bindActionButtons();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'Space' || code === 'KeyW') this.actions.jumpPressed = true;
        if (code === 'KeyJ' || code === 'KeyZ') this.actions.punchPressed = true;
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK' || code === 'KeyX') {
          this.actions.dashPressed = true;
          this.dashHoldKey = true;
        }
      }
      this.keys.add(code);
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK' || code === 'KeyX') {
        if (this.dashHoldKey) this.actions.dashReleased = true;
        this.dashHoldKey = false;
      }
      this.keys.delete(code);
    });
  }

  _bindAnalog() {
    const zone = document.getElementById('analog-zone');
    const base = document.getElementById('analog-base');
    const stick = document.getElementById('analog-stick');
    if (!zone || !base || !stick) return;

    const updateStick = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const maxRadius = Math.max(28, rect.width * 0.34);
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      this.analog.x = dx / maxRadius;
      this.analog.y = dy / maxRadius;
    };

    const resetStick = () => {
      this.analog.active = false;
      this.analog.pointerId = null;
      this.analog.x = 0;
      this.analog.y = 0;
      stick.style.transform = 'translate(0px, 0px)';
    };

    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.analog.active && this.analog.pointerId !== null) return;
      zone.setPointerCapture(e.pointerId);
      this.analog.active = true;
      this.analog.pointerId = e.pointerId;
      updateStick(e.clientX, e.clientY);
    });

    zone.addEventListener('pointermove', (e) => {
      if (!this.analog.active || e.pointerId !== this.analog.pointerId) return;
      updateStick(e.clientX, e.clientY);
    });

    const onEnd = (e) => {
      if (e.pointerId === this.analog.pointerId) resetStick();
    };
    zone.addEventListener('pointerup', onEnd);
    zone.addEventListener('pointercancel', onEnd);
    zone.addEventListener('lostpointercapture', resetStick);
  }

  _bindActionButtons() {
    const buttons = document.querySelectorAll('.act-btn');
    buttons.forEach((btn) => {
      const action = btn.dataset.action;
      let activePointerId = null;

      const setActionState = (isDown) => {
        if (action === 'jump') {
          this.actions.jump = isDown;
          if (isDown) this.actions.jumpPressed = true;
        } else if (action === 'punch') {
          this.actions.punch = isDown;
          if (isDown) this.actions.punchPressed = true;
        } else if (action === 'dash') {
          if (isDown && !this.dashHoldBtn) {
            this.actions.dashPressed = true;
          } else if (!isDown && this.dashHoldBtn) {
            this.actions.dashReleased = true;
          }
          this.dashHoldBtn = isDown;
          this.actions.dash = isDown;
        } else if (action === 'crouch') {
          this.actions.crouch = isDown;
        }
      };

      const press = (e) => {
        e.preventDefault();
        if (activePointerId !== null) return;
        activePointerId = e.pointerId;
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('active');
        setActionState(true);
      };

      const release = (e) => {
        if (activePointerId !== null && e.pointerId !== activePointerId) return;
        e.preventDefault();
        activePointerId = null;
        btn.classList.remove('active');
        setActionState(false);
      };

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', () => {
        activePointerId = null;
        btn.classList.remove('active');
        setActionState(false);
      });
    });
  }

  getMoveX() {
    if (this.analog.active && Math.abs(this.analog.x) > 0.12) {
      return Math.max(-1, Math.min(1, this.analog.x));
    }
    let x = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    return x;
  }

  getDepthInput() {
    let d = 0;
    if (this.keys.has('ArrowUp')) d -= 1;
    if (this.keys.has('ArrowDown')) d += 1;
    if (d !== 0) return Math.max(-1, Math.min(1, d));
    if (this.analog.active && Math.abs(this.analog.y) > 0.22) {
      return Math.max(-1, Math.min(1, this.analog.y));
    }
    return 0;
  }

  isCrouching() {
    return this.actions.crouch || this.keys.has('KeyS');
  }

  isDashHeld() {
    return this.dashHoldKey || this.dashHoldBtn;
  }

  consumePressed() {
    const res = {
      jump: this.actions.jumpPressed,
      punch: this.actions.punchPressed,
      dash: this.actions.dashPressed,
      dashReleased: this.actions.dashReleased,
    };
    this.actions.jumpPressed = false;
    this.actions.punchPressed = false;
    this.actions.dashPressed = false;
    this.actions.dashReleased = false;
    return res;
  }
}
