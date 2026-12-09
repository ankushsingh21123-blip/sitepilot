# SitePilot

Agency demo: a client site with a lead-capture chat widget, rule-based lead scoring, and an automation log showing what would fire for each lead (tag, sales webhook, nurture sequence).

## What it does
- Bot setup: agency name, hot-lead threshold, qualifying questions.
- Live widget preview: the visitor answers four qualifying questions and the bot walks the flow.
- Scoring engine: parses budgets written as `60k`, `1.2 lakh`, `2 cr`, `20,000`; reads urgency; weights the requested service; outputs a 0-100 score, a Hot/Warm/Cold tag and the automation actions.
- Leads panel: captured leads with tag and score bar; the automation log records each action with a timestamp.

## Stack
Vanilla HTML, CSS and JavaScript with no build step. `rules.js` is a UMD module so the same logic runs in the browser and under Node.

## Run
Open `index.html`, or run `python3 -m http.server` in this folder.

## Test
```
node test.js
```
20 assertions cover budget parsing, timeline parsing, scoring bands, threshold overrides, missing-budget flagging and the chat flow state machine.

## Notes
Data stays in `localStorage`; there is no backend. Chat replies are rule-driven (question sequence plus scoring), not a hosted LLM.
