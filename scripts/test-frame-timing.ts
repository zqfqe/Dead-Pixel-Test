import assert from 'node:assert/strict';
import {summarizeFrames,timingEnvelope,frameCsv} from '../data/frameTiming';
assert.equal(summarizeFrames([]),null);
assert.equal(summarizeFrames([16,0]),null);
assert.equal(summarizeFrames([Infinity]),null);
const stable=summarizeFrames(Array(60).fill(1000/60))!;
assert.ok(Math.abs(stable.fps-60)<1e-8);assert.ok(stable.stddev<1e-8);assert.equal(stable.long,0);
const varied=summarizeFrames([10,10,10,30])!;
assert.equal(varied.median,10);assert.equal(varied.mean,15);assert.equal(varied.p95,30);assert.equal(varied.long,1);
assert.equal(timingEnvelope([1,2,9,4],2)[1].max,9);
assert.equal(frameCsv([10,20]).split('\n')[2],'2,30.000000,20.000000');
console.log('PASS frame timing statistics, invalid values, peak-preserving plot and CSV');

import {codeGray,graySteps,gammaReference} from '../data/visualPatterns';
assert.deepEqual([1,2,5,10].map(codeGray),[3,5,13,26]);
assert.equal(graySteps.length,21);assert.equal(graySteps[0],0);assert.equal(graySteps[20],255);
assert.equal(gammaReference(2.2),186);
console.log('PASS visual pattern RGB reference math');
