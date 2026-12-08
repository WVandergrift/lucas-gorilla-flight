// The flight uses logical pixels so the gaps stay playable at phone and TV sizes.
export const HEIGHT = 240;
export const GAP = 92;
export const GATE_WIDTH = 23;
export const GATE_COUNT = 10;
export const PHYSICS_STEP = 1 / 120;
const FLAP_SPEED = 174;
const GRAVITY = 565;
const FALL_LIMIT = 207;

export class Flight {
  constructor(width) {
    this.x = Math.min(118, Math.round(width * .235));
    this.y = HEIGHT / 2;
    this.velocity = 0;
    this.remainder = 0;
    this.sinceFlap = 1;
    this.cleared = 0;
    this.bananas = 0;
    this.result = null;
    this.distance = 0;
    let center = HEIGHT / 2;
    this.gates = Array.from({length:GATE_COUNT}, (_, i) => {
      center = Math.max(68, Math.min(HEIGHT-68, center + (Math.random()-.5)*62));
      return {x:this.x+137+i*121, center, collected:false, passed:false};
    });
  }
  flap() {
    if (this.result) return;
    // Set the impulse even in a dive. Rapid taps never compound the launch speed.
    this.velocity = -FLAP_SPEED;
    this.sinceFlap = 0;
  }

  advance(seconds) {
    this.remainder += seconds;
    while (this.remainder + 1e-10 >= PHYSICS_STEP && !this.result) {
      this.step(PHYSICS_STEP);
      this.remainder -= PHYSICS_STEP;
    }
  }

  step(dt) {
    if (this.result) return;
    this.sinceFlap += dt;
    const next = Math.min(FALL_LIMIT, this.velocity + GRAVITY * dt);
    this.y += (this.velocity + next) * .5 * dt;
    this.velocity = next;
    const travel = 74 * dt;
    this.distance += travel;
    for (const gate of this.gates) gate.x -= travel;

    // The hit box follows the rider's torso; the tips of the paper wings are forgiving.
    if (this.y < 5 || this.y > HEIGHT-7) { this.result = 'crash'; return; }
    for (const gate of this.gates) {
      const overlaps = this.x+8 > gate.x && this.x-8 < gate.x+GATE_WIDTH;
      if (overlaps && Math.abs(this.y-gate.center) > GAP/2-6) {
        this.result = 'crash'; return;
      }
      if (!gate.collected && Math.abs(gate.x+GATE_WIDTH/2-this.x)<18 && Math.abs(this.y-gate.center)<18) {
        gate.collected = true;
        this.bananas++;
      }
      if (!gate.passed && gate.x+GATE_WIDTH < this.x-8) {
        gate.passed = true;
        this.cleared++;
        if (this.cleared === GATE_COUNT) this.result = 'win';
      }
    }
  }
}
