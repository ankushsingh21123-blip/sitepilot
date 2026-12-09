(function () {
  var R = window.SitePilotRules;
  var KEY = 'sitepilot.v1';
  var state = load();
  var flow = null;

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { agency: 'Auraa Media Studio', threshold: 60, questions: R.defaultQuestions(), leads: [], log: [] };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function el(id) { return document.getElementById(id); }

  function renderQuestions() {
    var ul = el('qList');
    ul.innerHTML = '';
    state.questions.forEach(function (q) {
      var li = document.createElement('li');
      li.textContent = q;
      ul.appendChild(li);
    });
  }

  function bubble(text, who) {
    var d = document.createElement('div');
    d.className = 'bub ' + who;
    d.textContent = text;
    el('thread').appendChild(d);
    el('thread').scrollTop = el('thread').scrollHeight;
  }

  function renderLeads() {
    var box = el('leads');
    box.innerHTML = '';
    if (!state.leads.length) {
      box.innerHTML = '<p class="hint">No leads yet. Finish a chat on the left.</p>';
    }
    state.leads.slice().reverse().forEach(function (l) {
      var d = document.createElement('div');
      d.className = 'lead';
      d.innerHTML = '<div class="row"><span class="mail"></span><span class="pill ' + l.tag + '">' + l.tag + '</span></div>' +
        '<div class="meta"></div><div class="bar"><i style="width:' + l.score + '%"></i></div>';
      d.querySelector('.mail').textContent = l.email || '(no email)';
      d.querySelector('.meta').textContent = l.service + ' · budget ' + (l.budget || 0) + ' · ' + l.timeline + ' · score ' + l.score;
      box.appendChild(d);
    });
    var log = el('log');
    log.innerHTML = '';
    state.log.slice(-14).reverse().forEach(function (line) {
      var li = document.createElement('li');
      li.textContent = line;
      log.appendChild(li);
    });
  }

  function startChat() {
    flow = R.startFlow(state.agency);
    el('thread').innerHTML = '';
    bubble(R.nextPrompt(flow, state.questions), 'bot');
  }

  function submitReply(text) {
    if (!flow) startChat();
    bubble(text, 'visitor');
    flow = R.answer(flow, text, state.questions);
    bubble(flow.prompt, 'bot');
    if (flow.done) {
      var scored = R.scoreLead(flow.lead, { hotThreshold: state.threshold });
      var lead = {
        email: flow.lead.email, service: flow.lead.service, budget: scored.budget,
        timeline: scored.timeline, score: scored.score, tag: scored.tag
      };
      state.leads.push(lead);
      var stamp = new Date().toLocaleTimeString();
      scored.actions.forEach(function (a) {
        state.log.push(stamp + '  ' + lead.email + '  ' + a);
      });
      save();
      renderLeads();
      flow = R.startFlow(state.agency);
      bubble('(lead saved: ' + lead.tag + ' / ' + lead.score + ')', 'bot');
    }
  }

  el('chatForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = el('msg').value.trim();
    if (!v) return;
    el('msg').value = '';
    submitReply(v);
  });
  el('agency').addEventListener('input', function (e) {
    state.agency = e.target.value || 'our studio';
    save();
  });
  el('threshold').addEventListener('input', function (e) {
    state.threshold = Number(e.target.value);
    el('thOut').textContent = state.threshold;
    save();
  });
  el('reset').addEventListener('click', function () {
    state.leads = [];
    state.log = [];
    save();
    renderLeads();
    startChat();
  });

  el('agency').value = state.agency;
  el('threshold').value = state.threshold;
  el('thOut').textContent = state.threshold;
  renderQuestions();
  renderLeads();
  startChat();
})();
