import assert from 'node:assert/strict';
import {SOURCE_FEATURE_DECISIONS,sourceFeatureDecision,shouldRenderSourceFeature} from '../source-feature-decisions.js';

const decision=sourceFeatureDecision('NGA14-369233','C15_R12');
assert.equal(decision.decision,'exclude-from-rendering');
assert.equal(decision.sourceGeometry.widthMetres,12.8546);
assert.equal(decision.sourceGeometry.depthMetres,24.2344);
assert.equal(decision.sourceGeometry.heightMetres,16.4435);
assert.equal(decision.evidence.acquisitionDate,'2024-05-16');
assert.equal(decision.evidence.reviewSha256,'14239313a477aee73a11e8709fc6bb661b913a8291d8197953e25d1367de5602');
assert.match(decision.limitation,/does not identify the parcel owner/);
assert.equal(shouldRenderSourceFeature('NGA14-369233','C15_R12'),false);
assert.equal(shouldRenderSourceFeature('NGA14-369233','C15_R13'),true,'a decision applies only to its recorded source tile');
assert.equal(shouldRenderSourceFeature('NGA14-369234','C15_R12'),true,'neighboring source features remain visible');
assert.deepEqual(Object.keys(SOURCE_FEATURE_DECISIONS),['NGA14-369233'],'only the directly reviewed source feature is excluded');
console.log('PASS: the dated NAIP-backed exclusion is scoped to one reviewed source feature and tile.');
