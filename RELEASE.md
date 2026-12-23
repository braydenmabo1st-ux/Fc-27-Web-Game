# Ultimate Team build

Run the browser client through node serve.cjs. It loads the local GLB and Three.js modules from this project. The home screen has one match route into Ultimate Team. Squad Battles owns the kickoff, difficulty, opponent refresh and rewards loop.

The card pool is built from the four included roster groups. Card OVR determines Bronze, Silver or Gold tier. Local card overrides can be placed in data/fc27_cards.json using version 1. Player identity continues to resolve through roster player and team IDs.

Bronze, Silver and Gold packs use tier weighted five item draws. Club storage, duplicates, coins, squad, weekly Battle Points and rank rewards persist in localStorage. Export or import a JSON save from Club Hub. Pack rewards can be opened from Store / Packs.

The 36 PlayStyles use six canonical categories. Their individual SVG paths appear in the showcase, card rows and HUD. Only an equipped enhanced style creates an overhead popup. Popup placement follows the head anchor and uses a per player and style cooldown.

## Checks

Run node tests/check-ultimate-team.cjs, node tests/check-roster-flow.cjs, node tests/check-walkout.cjs, node tests/validate-pipeline.cjs, node tests/check-yamal-playstyles.cjs, node tests/check-visual-overhaul.cjs, and node tests/check-release.cjs. Set CHROME_PATH if Chrome is installed at a different path.

Browser screenshots and results are saved under validation. The Yamal render uses his warm brown profile, low curly taper, soft eye shading and Barcelona home kit. The shared GLB and profile morphs provide an approximation. They do not produce a scanned Lamine Yamal face.
