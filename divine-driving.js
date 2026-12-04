// Allocation-free arcade driving, independent of renderer and input devices.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const finite = v => Number.isFinite(v) ? v : 0;

export function resetDivineDrive(state, heading = 0) {
  state.heading = finite(heading);
  state.speed = state.vx = state.vz = state.steer = 0;
  state.charge = 1;
  state.boosting = state.hover = state.divine = state.boostLocked = false;
  state.hoverHeight = state.shieldTime = state.shieldCooldown = 0;
  return state;
}

export function createDivineDriveState(heading = 0) {
  return resetDivineDrive({}, heading);
}

export function activateDivineShield(state) {
  if (!state.divine || state.shieldCooldown > 0 || state.charge < .22) return false;
  state.charge -= .22;
  state.shieldTime = 4;
  state.shieldCooldown = 12;
  return true;
}

export function toggleDivineHover(state) {
  if (!state.divine || (!state.hover && state.charge < .12)) return false;
  state.hover = !state.hover;
  return true;
}

export function stepDivineDrive(state, input, dt) {
  let remaining = clamp(finite(dt), 0, .1);
  const throttle = clamp(finite(input.throttle), -1, 1);
  const steering = clamp(finite(input.steer), -1, 1);
  const brake = clamp(finite(input.brake), 0, 1);
  state.divine = input.divine === true;
  if (!state.divine) {
    state.hover = false;
    state.boosting = false;
    state.shieldTime = 0;
  }
  if (!input.boost) state.boostLocked = false;
  // A bounded 120 Hz substep gives matching handling at 30/60 Hz and after pauses.
  while (remaining > 1e-8) {
    const h = Math.min(1 / 120, remaining);
    remaining -= h;
    state.shieldTime = Math.max(0, state.shieldTime - h);
    state.shieldCooldown = Math.max(0, state.shieldCooldown - h);
    state.boosting = state.divine && !!input.boost && !state.boostLocked &&
      state.charge > 0 && throttle > .1 && state.speed >= 0 && brake < .1 && !input.handbrake;
    const drain = (state.boosting ? .24 : 0) + (state.hover ? .055 : 0);
    state.charge = clamp(state.charge + (drain ? -drain : .115) * h, 0, 1);
    if (state.charge <= 0) {
      state.boostLocked = true;
      state.boosting = state.hover = false;
    }
    state.hoverHeight += ((state.hover ? 4 : 0) - state.hoverHeight) * (1 - Math.exp(-3.2 * h));
    if (!state.hover && state.hoverHeight < .001) state.hoverHeight = 0;
    state.steer += (steering - state.steer) * (1 - Math.exp(-9 * h));
    const oldSpeed = state.speed;
    const magnitude = Math.abs(oldSpeed);
    const opposite = throttle * oldSpeed < 0 && magnitude > .12;
    if (brake > 0 || opposite || input.handbrake) {
      const decel = Math.max(brake * 28, opposite ? 21 * Math.abs(throttle) : 0,
        input.handbrake ? 9 : 0);
      state.speed = Math.sign(oldSpeed) * Math.max(0, magnitude - decel * h);
    } else if (throttle !== 0) {
      const top = throttle < 0 ? 13 : state.boosting ? 85 : 42;
      const acceleration = throttle < 0 ? 8 : state.boosting ? 32 : 15;
      if (magnitude < top) state.speed += throttle * acceleration * Math.max(.12, 1 - magnitude / (top * 1.13)) * h;
      // Release boost without snapping instantly from 85 to 42 m/s.
      if (Math.abs(state.speed) > top) state.speed = Math.sign(state.speed) * Math.max(top, Math.abs(state.speed) - 13 * h);
    } else {
      state.speed = Math.sign(oldSpeed) * Math.max(0, magnitude - (.55 + magnitude * .018) * h);
    }
    state.speed = clamp(state.speed, -13, state.boosting ? 85 : Math.max(42, magnitude));
    const yawRate = 1.55 / (1 + Math.abs(state.speed) * .035);
    state.heading += state.steer * yawRate * Math.min(1, Math.abs(state.speed) / 4) *
      Math.sign(state.speed) * (input.handbrake ? 1.3 : 1) * h;
    const sin = Math.sin(state.heading), cos = Math.cos(state.heading);
    const lateral = (state.vx * cos + state.vz * sin) * Math.exp(-(input.handbrake ? .9 : state.hover ? 5 : 10) * h);
    state.vx = sin * state.speed + cos * lateral;
    state.vz = -cos * state.speed + sin * lateral;
  }
  return state;
}
