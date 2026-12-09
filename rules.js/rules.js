// SitePilot rules engine: lead scoring, budget parsing, bot flow and automation planning.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SitePilotRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function parseBudget(text) {
    if (text == null) return 0;
    var s = String(text).toLowerCase().replace(/[₹,\s]/g, '');
    if (!s) return 0;
    var m = s.match(/(\d+(?:\.\d+)?)(k|lakh|lac|l|cr|crore)?/);
    if (!m) return 0;
    var n = parseFloat(m[1]);
    if (!isFinite(n)) return 0;
    var unit = m[2] || '';
    if (unit === 'k') n *= 1000;
    else if (unit === 'lakh' || unit === 'lac' || unit === 'l') n *= 100000;
    else if (unit === 'cr' || unit === 'crore') n *= 10000000;
    return Math.round(n);
  }

  function parseTimeline(text) {
    var s = String(text || '').toLowerCase();
    if (/asap|immediate|now|this week|urgent|1 week/.test(s)) return 'now';
    if (/month|4 weeks|few weeks|2 weeks|3 weeks/.test(s)) return 'month';
    if (/quarter|later|next year|someday|exploring|no rush/.test(s)) return 'later';
    return 'unknown';
  }

  var SERVICE_WEIGHT = { website: 2, chatbot: 3, automation: 3, app: 2, seo: 1 };

  function scoreLead(lead, opts) {
    opts = opts || {};
    var hotAt = opts.hotThreshold == null ? 60 : opts.hotThreshold;
    var budget = typeof lead.budget === 'number' ? lead.budget : parseBudget(lead.budget);
    var timeline = lead.timeline || parseTimeline(lead.when);
    var service = (lead.service || '').toLowerCase();
    var score = 0;
    if (budget >= 100000) score += 45;
    else if (budget >= 50000) score += 35;
    else if (budget >= 20000) score += 22;
    else if (budget > 0) score += 10;
    if (timeline === 'now') score += 30;
    else if (timeline === 'month') score += 18;
    else if (timeline === 'later') score += 5;
    score += SERVICE_WEIGHT[service] || 0;
    if (lead.email && /.+@.+\..+/.test(lead.email)) score += 5;
    if (lead.notes) score += 3;
    score = Math.max(0, Math.min(100, score));
    var tag = score >= hotAt ? 'Hot' : score >= Math.round(hotAt * 0.5) ? 'Warm' : 'Cold';
    var actions = [];
    if (tag === 'Hot') {
      actions.push('tag:' + tag);
      actions.push('notify:#sales (webhook)');
      actions.push('book:discovery-call');
    } else if (tag === 'Warm') {
      actions.push('tag:' + tag);
      actions.push('sequence:nurture-3-email');
    } else {
      actions.push('tag:' + tag);
      actions.push('sequence:monthly-newsletter');
    }
    if (budget === 0) actions.push('flag:budget-missing');
    return { budget: budget, timeline: timeline, score: score, tag: tag, actions: actions };
  }

  function defaultQuestions() {
    return [
      'What do you need built? (website, chatbot, automation, app)',
      'What budget range are you working with?',
      'When would you like to start?',
      'Best email for the proposal?'
    ];
  }

  function startFlow(agency) {
    return { step: 0, agency: agency || 'our studio', answers: [] };
  }

  function nextPrompt(state, questions) {
    var qs = questions && questions.length ? questions : defaultQuestions();
    if (state.step === 0) return 'Hi! You are chatting with ' + state.agency + '. ' + qs[0];
    if (state.step < qs.length) return qs[state.step];
    return 'Thanks! A teammate will send a proposal shortly.';
  }

  function answer(state, text, questions) {
    var qs = questions && questions.length ? questions : defaultQuestions();
    var s = { step: state.step + 1, agency: state.agency, answers: state.answers.concat([String(text || '').trim()]) };
    s.done = s.step >= qs.length;
    s.prompt = nextPrompt(s, qs);
    if (s.done) s.lead = leadFromAnswers(s.answers);
    return s;
  }

  function leadFromAnswers(answers) {
    var a = answers || [];
    var serviceText = (a[0] || '').toLowerCase();
    var service = 'website';
    if (/bot|chat/.test(serviceText)) service = 'chatbot';
    else if (/auto|zapier|n8n|workflow/.test(serviceText)) service = 'automation';
    else if (/app|mobile/.test(serviceText)) service = 'app';
    else if (/seo|ads|market/.test(serviceText)) service = 'seo';
    return { service: service, budget: a[1] || '', when: a[2] || '', email: a[3] || '' };
  }

  return {
    parseBudget: parseBudget,
    parseTimeline: parseTimeline,
    scoreLead: scoreLead,
    defaultQuestions: defaultQuestions,
    startFlow: startFlow,
    nextPrompt: nextPrompt,
    answer: answer,
    leadFromAnswers: leadFromAnswers
  };
});
