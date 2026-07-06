// Run with: node test-acoustic.js
const M = require('./acoustic-model.js');

let passed = 0, failed = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) passed++;
  else { failed++; console.error(`FAIL ${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
}

check('mean', M.meanAmplitude([0.5, -0.5, 1, -1]), 0.75);
check('mean empty', M.meanAmplitude([]), 0);
check('rms', M.rms([1, -1, 1, -1]), 1);
check('rms half', M.rms([0.5, -0.5]), 0.5);

check('dbfs full scale', M.dbfs(1), 0);
check('dbfs half', M.dbfs(0.5), -6);
check('dbfs silence', M.dbfs(0), -100);
check('dbfs tiny floors', M.dbfs(1e-9), -100);

const flat = [0.1, -0.1, 0.1, -0.1, 0.1, -0.1, 0.1, -0.1, 0.1, -0.1];
check('anomaly flat', M.anomalyRatio(flat, 1.75), 0);
const spiky = [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.9, 0.9];
check('anomaly spiky', M.anomalyRatio(spiky, 1.75), 0.2);
check('anomaly silence', M.anomalyRatio([0, 0, 0], 1.75), 0);

check('classify A', M.classify(-60, 0.05).grade, 'A');
check('classify B', M.classify(-60, 0.2).grade, 'B');
check('classify C', M.classify(-30, 0.05).grade, 'C');
check('classify D', M.classify(-30, 0.2).grade, 'D');

check('eq loud room cuts lows', M.eqSuggestion(0.7, false).lowDb, -4.5);
check('eq quiet room boosts lows', M.eqSuggestion(0.2, false).lowDb, 2.0);
check('eq resonant cuts highs', M.eqSuggestion(0.2, true).highDb, -2.5);

const a = M.analyze(spiky);
check('analyze anomaly', a.anomalyRatio, 0.2);
check('analyze resonance flag', a.resonanceWarning, true);
check('analyze has verdict', typeof a.verdict.grade, 'string');
check('analyze quiet flat is A', M.analyze(flat.map(x => x * 0.05)).verdict.grade, 'A');

console.log(`room-acoustics: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
