import assert from 'node:assert/strict';
import {createVisualCaptureBudget} from '../visual-capture-budget.js';

// RAF timestamps and the measurement clock may have different absolute offsets.
// Only the measured duration belongs on the RAF deadline.
let clock=50000;
const budget=createVisualCaptureBudget({interval:16,now:()=>clock});
const done=budget.claim(1000,'cube');
assert(done);
assert.equal(budget.claim(1000,'mirror'),null,'only one capture can start in a RAF');
clock+=30;done();
clock+=1000;done();
assert.equal(budget.stats().captures,1,'finishing twice does not count or reschedule twice');
assert.equal(budget.stats().lastCostMs,30);
assert.equal(budget.claim(1050,'mirror'),null,'slow capture creates a cooldown');
assert.equal(budget.claim(1119,'mirror'),null,'30ms work gets its full 90 ms cooldown after completion');
const mirror=budget.claim(1120,'mirror');
assert(mirror,'measured cooldown expires in RAF time even with a different measurement-clock offset');
clock+=1;mirror();
assert.equal(budget.claim(1120,'cube'),null,'same RAF stays unavailable after capture finishes');
assert.equal(budget.claim(1136,'cube'),null,'nonzero work time is included before the next interval');
assert(budget.claim(1137,'cube'));
assert.equal(budget.stats().maximumSceneCapturesPerFrame,1);

// Regression: the old 500 ms deadline was already stale after a 9000 ms capture,
// allowing another probe on the very next foreground frame.
let heavyClock=0;
const heavy=createVisualCaptureBudget({now:()=>heavyClock});
const finishHeavy=heavy.claim(1000,'slow cube');
heavyClock=9000;finishHeavy();
assert.equal(heavy.stats().lastCostMs,9000);
for(const time of [10016,10500,19999])assert.equal(heavy.claim(time,'mirror'),null,'heavy capture yields foreground frames after completion');
assert(heavy.claim(20000,'mirror'),'heavy capture resumes after the bounded 10 s cooldown');

// Zero-cost captures retain the original configured frame interval.
let fastClock=0;
const fast=createVisualCaptureBudget({interval:16,now:()=>fastClock});
const finishFast=fast.claim(0,'cube');finishFast();
assert.equal(fast.claim(0,'mirror'),null);
assert.equal(fast.claim(15,'mirror'),null);
assert(fast.claim(16,'mirror'),'fast captures preserve 16 ms cadence');

// Backward movement in a test/system clock cannot create negative work duration.
let backwardsClock=100;
const backwards=createVisualCaptureBudget({now:()=>backwardsClock});
const finishBackwards=backwards.claim(0,'cube');
backwardsClock=99;finishBackwards();
assert.equal(backwards.stats().lastCostMs,0);
assert.equal(backwards.claim(15,'mirror'),null);
assert(backwards.claim(16,'mirror'));

const startup=createVisualCaptureBudget({startAfter:1500,now:()=>0});
assert.equal(startup.claim(1499,'cube'),null,'first city frames render before auxiliary captures');
assert(startup.claim(1500,'cube'));
console.log('PASS visual capture budget: completion-relative cooldown, 9000 ms regression, 10 s cap, fast cadence, clock offsets, one capture per RAF, idempotent finish and startup delay');
