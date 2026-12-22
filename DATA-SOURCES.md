# Squad and appearance data

## Ratings

The [EA Sports FC 27 ratings database](https://www.ea.com/games/ea-sports-fc/ratings) was checked on 21 December 2026. Of 2,228 squad entries, 1,896 were matched to an EA player ID. Their overall, position, alternate positions, core attributes, goalkeeper attributes, skill moves, weak foot and preferred foot come from that database. Matches use an earlier player ID where available, otherwise a name match with position and other context where needed. See `ratingSource` and `eaId` in `rosters.js`.

Of the remaining entries, 330 are marked `unverified prior snapshot`, one uses an FC 26 snapshot and one uses a partial FC 26 record. These should be reviewed before treating their ratings as official. The EA database changes over time. Team ATT, MID and DEF are rounded averages of the corresponding starting players' SHO, PAS and DEF. OVR is the rounded mean of the starting XI's OVRs. These are game-specific calculations, not official EA team ratings. The interface recalculates them after a pre-match swap.

## Appearances

The WebGL renderer creates a separate immutable material record for each player and uses a dedicated skin shading response. Hair and kit colors do not multiply skin color. There are no random or name-hash skin or hair assignments.

For 1,745 squad entries, skin colors were sampled from the publicly displayed EA player portrait. Hair colors were sampled or manually adjusted. Lighting, image quality and portrait age can affect these samples. The hair and facial-hair styles for 129 entries, representing 86 unique players, were reviewed against those portraits. Other styles remain unverified approximations. The 483 entries without usable portrait samples use a neutral material and no hair until reviewed. These are not verified likenesses.

Builds are estimated from height and weight in the [FC 26 SoFIFA-format snapshot](https://sofifa.com/) where available. The remaining builds use the athletic default. Boots, sleeves, socks and accessories are illustrative. Some older EA portraits are associated through `portraitId` without changing the rating source. The game uses stylized meshes rather than individual face scans.

`APPEARANCE-AUDIT.csv` lists every squad entry, its rating source, appearance values and review status. Edit `rosters.js` to refine a profile. A reviewed style does not imply the sampled color or the full likeness was independently verified.

## Squad selection

Club names and starting lineups were assembled from public ESPN roster and match data for the 2026/27 top flights. Club starting lineups carry a `lineupDate` where available. The remaining five club players are substitutes. Formation slots and international starting XIs are projected for this game.

- [Premier League](https://www.espn.com/soccer/league/_/name/eng.1)
- [La Liga](https://www.espn.com/soccer/league/_/name/esp.1)
- [Bundesliga](https://www.espn.com/soccer/league/_/name/ger.1)
- [2026 World Cup squad dataset](https://github.com/DgrnBoi/Ultimate-World-Cup-Dataset/blob/main/world_cup_2026_squads_new.csv)

The 48 World Cup squads use the public squad dataset. Italy and Denmark use national squad entries from the earlier FC 26 snapshot. Kit colors are approximations and the game has no official club licensing.

The corrected Korean player heights use the [FC Tokyo profile](https://www.fctokyo.co.jp/en/news/details/341212/) and [Kashima Antlers profile](https://www.antlers.co.jp/en/blogs/news/104610). Kim Seung-gyu’s partial rating record uses [FIFACM](https://www.fifacm.com/26/player/191655). Frantzdy Pierrot’s beard is based on a [public photo description](https://static.bongda24h.vn/medias/original/2026/05/22/frantzdy-pierrot-haiti-2205155639.jpg); his skin and hair remain unverified.


### Future Stars and appearance update

The bundled FUTBIN tracker snapshot supplies 46 matching Future Stars card
ratings, positions and six face stats. The FC27 community CSV supplies unique
name matches for 47 of the 60 local promo entries, including EA ID,
nationality, club and height. These are snapshots, not live upgrades.
Unmatched records retain their previous values. Appearance samples are
estimates from public portrait references, and hair styles remain subject to
review. The available FC27 CSV does not contain individual face meshes or
hair/skin fields. The model therefore still uses a shared base mesh and
procedural hair where no individual reference is available.

Sources: [FUTBIN Future Stars tracker](https://www.futbin.com/dynamic-players/future-stars)
and [FC27 community dataset](https://github.com/mattabelhom/fc-27-players-dataset).

### Walkout nationality data

Primary nationality data comes from the [FC 27 community dataset](https://github.com/mattabelhom/fc-27-players-dataset), sourced from FIFPlay on October 11, 2026. The generator matches roster IDs and unique promo names. Local national-team records and the earlier [FC26 DataHub](https://github.com/ismailoksuz/EAFC26-DataHub/blob/main/data/players.csv) provide fallbacks.
