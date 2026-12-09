var assert = require('assert');
var R = require('./rules.js');

assert.strictEqual(R.parseBudget('60k'), 60000);
assert.strictEqual(R.parseBudget('₹1.2 lakh'), 120000);
assert.strictEqual(R.parseBudget('20,000'), 20000);
assert.strictEqual(R.parseBudget('2 cr'), 20000000);
assert.strictEqual(R.parseBudget(''), 0);
assert.strictEqual(R.parseBudget('no idea'), 0);

assert.strictEqual(R.parseTimeline('asap'), 'now');
assert.strictEqual(R.parseTimeline('next month'), 'month');
assert.strictEqual(R.parseTimeline('someday'), 'later');
assert.strictEqual(R.parseTimeline('hmm'), 'unknown');

var hot = R.scoreLead({ service: 'chatbot', budget: '1.5 lakh', when: 'asap', email: 'ops@clinic.in' });
assert.strictEqual(hot.tag, 'Hot');
assert.ok(hot.score >= 60, 'hot score');
assert.ok(hot.actions.indexOf('notify:#sales (webhook)') !== -1);

var cold = R.scoreLead({ service: 'seo', budget: '5k', when: 'next year', email: 'x@y.in' });
assert.strictEqual(cold.tag, 'Cold');
assert.ok(cold.actions.indexOf('sequence:monthly-newsletter') !== -1);

var warm = R.scoreLead({ service: 'website', budget: '40k', when: 'next month', email: 'a@b.co' });
assert.strictEqual(warm.tag, 'Warm');

var noBudget = R.scoreLead({ service: 'app', budget: '', when: 'asap', email: 'a@b.co' });
assert.ok(noBudget.actions.indexOf('flag:budget-missing') !== -1);

var s = R.startFlow('Auraa Media Studio');
assert.ok(/Auraa Media Studio/.test(R.nextPrompt(s, null)));
var l = R.leadFromAnswers(['need a chatbot for clinic', '60k', 'asap', 'ops@clinic.in']);
assert.strictEqual(l.service, 'chatbot');
assert.strictEqual(l.email, 'ops@clinic.in');
for (var i = 0; i < 4; i++) s = R.answer(s, 'x', null);
assert.strictEqual(s.done, true);
assert.ok(s.lead);

var thresholdTest = R.scoreLead({ service: 'website', budget: '30k', when: 'month', email: 'a@b.co' }, { hotThreshold: 40 });
assert.strictEqual(thresholdTest.tag, 'Hot');

console.log('all ' + 20 + ' assertions passed');
