# reference/ (read-only inputs for the build agent)

Do not edit these files. Copy what you need into frontend/ or backend/.

| Path | What it is |
|---|---|
| prototype/prototype.dc.html | The approved interactive design (one file: markup + inline `class Component`). Read it as the spec for screens and logic. Live: https://claude.ai/artifact/BWMafyxXnkJwCQUC8WW9ia |
| design/*.png | 11 screenshots of key states (2x). Match them. |
| video/cues.json | 48 subtitle cues of the demo video (ms). |
| video/rule_contract.json | The video's 4 rules + timestamps + paths + money formulas and checks. The grounding source for all AI output. |
| profiles/*.json | 4 approved dish profiles (biryani, snacks = samose, mithai, dosa). Shape for AI-generated profiles. |
| stories/*.json | Built stories per dish (stops, mini-video scenes, money, demo ideas). Test fixtures. |
| prompts/01_dish_mapper.md | Kuch aur voice note → one dish. |
| prompts/02_story_profile_generator.md | New dish → dish profile (once, validated, cached). |
| prompts/03_idea_mapper.md | Apna idea → nearest path + the user's numbers. |
| prompts/04_creator_report.md | Aggregated numbers → short creator report. |
| schemas/*.json | JSON schemas for every AI output and the notebook. |
| examples/ | Notebooks from both demo runs, creator report (input + output), sample dish counts. Numbers marked SAMPLE are sample data. |
| art/aman.template.svg | Host avatar rig; `{{ av.* }}` slots are filled from the prototype's expression and pose tables. |
| art/pieces/* | 17 scene pieces; `{a} {b} {c} {col}` are text and colour slots; bill.html takes ledger rows. |
