# PlayStyles and showcase

The 36 styles are registered in `FC27_PLAYSTYLES` across Scoring (8), Passing (6), Ball Control (5), Defending (6), Physical (5), and Goalkeeper (6). Each has an original vector symbol, action events and a shared badge renderer. `PlayStyles.setStyles` accepts base and enhanced IDs or names and caps enhanced styles at three. The Player Details editor exposes the full catalog.

Live indicators use a pooled screen layer projected from the cloned head bone when available. They expire after 1.25 seconds and deduplicate the same player/style for 1.8 seconds. Existing action hooks cover shots, passes, tackles and saves. Rapid activates after a ball carrier reaches sprint speed.

Hold Z with a shot or pass for a low driven shot or inventive pass. On a gamepad, hold LT/L2 with the shot or pass button. Existing controls remain available.

The Barcelona kit uses a continuous mirrored front/back pattern and per-triangle UV islands. Yamal uses the shared base face with a warm-brown color profile and a procedural tapered crop. Individual facial geometry remains limited by the base mesh.

Validation evidence is in `validation/yamal-validation.json` and the adjacent Day, Night and Rapid screenshots. Run `node tests/check-yamal-playstyles.cjs` with Chrome installed, or set `CHROME_PATH` to its executable. The test starts a temporary local server and uses a separate Chrome profile.
