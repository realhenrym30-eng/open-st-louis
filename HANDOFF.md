# Handoff notes

Written 25 December 2026, 10:30 pm (St. Louis), from the cloud session that built versions 4 to 8. This folder is the newest copy.

## What this is

A 3D model of St. Louis that runs in the browser from files in this folder. Three.js r170, no build step, no live servers. Python scripts prepare the data. It is for the owner's own use and is not for sale.

## What the owner asked for (standing instructions)

- Real places in their real positions. "All should be accurate locations." "Make the models actually accurate and the buildings textured like the real ones."
- Keep the evidence and provenance rules in `AGENTS.md`. Everything stays in the folder; nothing may depend on a live server.
- Look: like rezone.basil.place, not like Google's 3D data.
- Compare a render with his photo **from the same camera angle** before sending it. He has twice sent work back because it didn't look like the photo.
- Be efficient: few screenshots, test before sending. Send pictures after each step.
- 25 December 2026: "you dont need to keep doing the renders anymore." Check that models build without errors and run `verify.py`; skip pictures. Use Street View as the main look reference for everything (look only).
- 25 December 2026, order of work: remaining lidar-only landmarks; river water shader along the whole river; every river bridge; Clayton Rd from his recording; Hacienda, Rio Vista and Brazillian Ct; Ladue High (outside, inside, field; branch `ladue-wip`); then random streets from Street View all night. Publish each finished piece to GitHub without asking.
- Keep adding places until he says stop. Clayton comes last.

### Priority order

1. The Loop from his video (done, see below; corrections welcome).
2. **Washington University, "as the RIGHT COLOR and also hand modelled".** Brookings Hall and its quad are done (`washu.js`), and so is the rest of the campus (`campus.js`).
3. Every landmark that still uses an automatic lidar model: the 56 in `data/derived/places.json` (4 of them are WashU).
4. Rest of the zoo (list below).
5. City-wide business signs from `data/raw/business.json` (3,027 names from OpenStreetMap).
6. More realistic ordinary buildings.
7. "Make Clayton actually look like Clayton", last.

### Photos and Street View

He gives Street View screenshots and recordings as reference. Agreed rule: **look at them for materials, colours and what is there; don't copy pixels, trace or measure from them.** Positions come from OpenStreetMap, heights from USGS lidar, ground pictures from NAIP aerials. List each reference in the matching `evidence/` record (`looked_at` or `photos_looked_at`). His pictures are not in this folder; he can attach them again.

Murals, posters, logos, mascots and statues are our own simple versions, not copies of the real artwork. The Hi-Pointe gas station has an original "HI-POINTE" sign instead of the Amoco one for the same reason.

## Done in this session

**Speed**
- Ordinary windows no longer draw a room behind the glass. Only shop windows within about 40 m do (`surfaces.js` `seeInside` / `litPanes`, `textures.js` `nearW`).
- `kit.js` `build()` cuts big models into tiles and size classes. `main.js` `tickDetail()` hides pieces too small to see, swaps far trees for simpler ones, hides far parked cars.
- Shadows redraw every third frame. `keepPace()` lowers the drawing resolution when frames come slowly.
- 24 detailed cells load at once instead of 30.
- Triangles drawn per frame at the zoo: 9.5 million before, about 3.7 million plus shadows now. Measured in a software renderer, so real frame rates on the owner's computer are **not known**. Ask him.

**Controls**: H key or the top-right button hides the controls. The map credit stays, because the data licences ask for it.

**Zoo** (`zoo.js`, `zoo-wild.js`): Polar Bear Point rocks, sail and glass; the open-air penguin cove (moved to its mapped place); the zoo side of the Living World with the Wetterau Pavilion; River Camp and café; River's Edge exit cave with fish tank; elephant overlooks; Sun Bear Forest; planting beds, shrubs, tables, booths.

**The Loop** (`loop-fronts.js`): about 60 fronts written by hand from the owner's September 2026 video; mapped trolley tracks (`TRACKS` in `loop-data.js`); stops, planters, paving, string lights, people (`people.js`); City Hall and the roundabout; new car bodies (`car()` in `loop.js`, also used by all traffic).

**Added after version 8, on the owner's computer** (published at https://github.com/realhenrym30-eng/open-st-louis, public page https://realhenrym30-eng.github.io/open-st-louis/; the owner wants every finished step pushed there)
- Loading and speed (26 December 2026). A landmark needs its outline in `landmark-footprints.json`; the start-up data files are fetched with `no-cache`, because an older saved copy next to new code left buildings missing and blocked every model after them. Plain far blocks under a landmark (`ownerAt` in `main.js`, `l.early`) stay until its model is ready, then go. Lidar-found shapes that lie a third or more on a landmark are left out (`geometry.js`). Materials are baked one at a time in the background (`soon` in `surfaces.js`) and drop their copy in memory once uploaded. A builder may carry `.pieces` (see `group` in `campus.js`) so it is built a few buildings at a time. Use `kit.trim()` rather than `box()` for flat stone around windows. The zoo still stops the page for about 3 seconds when it is first built.
- Raised roads are continuous: `python scripts/decks.py` (after `lidar.py`, `city.py`, `river.py`) treats all roads as one network. Roads that are not bridges lie on the ground (the bare-earth grid already has the embankments); a bridge starts and ends at the height of its approach road; roads joining a high point ramp down. The first lidar step had read treetops and signs on short bridges and drawn streets up to 20 m in the air (Creekwood Lane, Clayton Rd at Lindbergh). `--check` counts loose ends without writing, `--list` names steep spots. Before running it again, restore its input: `git checkout 5040268 -- data/derived/roads data/city/raised.json`. The viewer has no detailed roads in Illinois.
- River bridges: `viewer/landmarks/bridges.js` (Musial, MLK, McKinley, Poplar Street, both Chain of Rocks, Merchants, MacArthur, Eads east side). `decks.py` writes their middle lines to `bridge-decks.js`; deck heights in its `RIVER` table are estimates where the lidar saw cables or trusses. Needs checking: look and truss count of Old Chain of Rocks, Poplar Street spans, all published sizes against their sources.
- Steamboats: `viewer/landmarks/steamboats.js`, 22 made-up packet boats in three groups where the lidar had seen barges, and along the levee. Decoration only.
- River: `python scripts/river.py` (run after `city_ground.py` and `city.py`) traces the whole Mississippi from the elevation grid, sets its level (`river_level` in `water.json`, used by `ground.js`), lowers the bed, and removes 189 barges and boats that the lidar step had taken for buildings, near and far (`data/city/false-boats.json` lists them). The two banks were surveyed on different days, about 4 m apart; the St. Louis side's level is used. The bank by the Chain of Rocks waterworks (`BANK`) is estimated from mapped roads and buildings.
- `fifty.js`: the last 51 landmarks that were plain lidar shapes, from City Hall to the Shrine of St. Joseph. Measured outlines and main heights, looks from Street View. Corrected outlines: the brewery is now the Brew House (was the visitor centre), Soulard Market is the market (was the lofts next door), Eugene Field House is the house plus its annex, and Park Plaza is its own entry. **Look not checked against Street View, needs checking**: Brew House, Lammert, Cupples House, Park Plaza, Second Presbyterian, Soulard Market, Magic Chef. Powell Hall's heights are estimated. No renders were compared (owner's instruction).
- `campus.js` + `campus-data.js`: the rest of Washington University, about 85 buildings in four groups (west campus, Olin Library and science halls, East End, South 40). `tools/massing.py campus` makes the data file: wings, eaves and ridges from OpenStreetMap outlines and the 2017 lidar. The `STYLE` table says how each building looks. McKelvey, Jubel, Weil, Schnuck, Sumers Welcome Center and the Shepley Drive garage have estimated heights. The models build without errors, but **no render of them has been compared with Street View**: the owner said on 25 December 2026 that renders are no longer needed.
- `washu.js`: Brookings Hall, Ridgley, Cupples I, Busch, Duncker, January, Holmes Lounge, the quad and the east steps. Brookings was compared with `Brookings.jpg` from the same camera angle. The east front has not been compared with a photo.
- `riverfront.js`: Old Cathedral, and an open covered footbridge at Walnut Street in place of a false building that stood on the highway. That the bridge has an open canopy is inferred. A landmark can now list `roads: [...]`, raised road ids that `main.js` then leaves out.
- `eagleton.js`: Eagleton Courthouse, whole building, because the owner asked for the dome to be fixed. The dome is a curve fitted to the lidar average and the mapped 170 m, not measured. Compared with the photo from the west.

- Driving (`viewer/drive.js`, 26 December 2026): sliding-tyre handling, handbrake drift, damage, fire, explosions, sound, horn. Every car can be shoved; poles, lights, signs, hydrants, benches, bins and small trees break off and cost little speed; buildings and big trees stop you. R puts the car back on the road. A car stands on the road piece right under it (`span()` in `traffic.js`), never on a deck beside or above. Test drive over 125 raised stretches at 18 m/s: never leaves the ground, typical bump 0.6 g, but a few spots still reach 9 to 12 g (ramps near Clayton Rd at -13276,431 and -13536,359; highway at -826,-430).
- Cars (`viewer/cars.js`): six made-up bodies (sedan, hatchback, coupe, SUV, pickup, van), each with a simpler version for far away. Traffic behind the camera is left out. **No parked cars**: the owner asked for them to go (26 December 2026). The car's time steps add up to exactly one frame; leftover time made it jerk.
- Road faults fixed over the whole map (December 26, 2026): widths in feet (`scripts/roadwidth.py`, same rule in `widthOf` in `roads.js`); missing roads are back (`MODELS` in `decks.py` lists the only roads with models of their own; `verify.py` checks); bridges keep 4.8 m free over roads they cross (an estimate where the lidar was lower), kinks rounded in `smooth`; `data/derived/roads/<cell>.json` has `near`, the roads just outside the cell; `Near` in `roads.js` compares absolute heights; crosswalks only where their full width is free; mapped sidewalks aren't drawn twice; no trees or furniture inside buildings (`blocked` in `geometry.js`); driveways over 25 m2 inside a building open its walls. Before rerunning `decks.py`: `git checkout 5040268 -- data/derived/roads data/city/raised.json`.
- View from the street (`tickStreet` in `main.js`): `horizon.js` hides cells, landmarks and far blocks that stay behind the buildings within 220 m; the far city is drawn per cell up to 2.6 km (`farView`, `landPieces` in `city.js`); `grass.js` grows blades within 40 m where the photo shows lawn (their places are made up); `worn` in `textures.js` gives asphalt patches and cracks (made up); soft shade under cars in `traffic.js`. `keepPace` goes by the middle frame and returns to full sharpness when a blurrier picture isn't faster.
- Walls of ramps and bridges are solid from both sides for cars and people (`rails` from `roads.js`, filed by `solidsOf`, used in `touch` and `aside` in `drive.js`); people can stand on decks and footbridges (`Crash.step`). Wall ends that stop short of each other are joined at the end of `buildRoads`. A landmark with `open: true` can list solid supports in `solid`.
- Clayton Road from 9645 to Lindbergh (`clayton.js`, 32 buildings) and the Science Center with its bridge over I-64 (`science.js`) are hand-built. Not modeled there: the houses between I-64 and Lindbergh, way 1204009511, and four small shops at the east end.
- The J.C. Penney warehouse with its painted walls (our own simple version of the mural) and Energizer Park (`west-downtown.js`) are hand-built. A landmark can sink or level the ground with `pads` (`level()` in `terrain.js`); the soccer field lies 12 m down that way.
- Olive Boulevard, University City and Olivette (Skinker to about -90.40): 46 map cells added. 204 buildings along the street modeled in `viewer/landmarks/olive.js`, one row each in `list-city.js` (`olive-<n>`), after looking at each in Street View (September/October 2026). Buildings hidden by trees keep their plain shape; 19 old lidar outlines that are gone now were taken out (`data/derived/footprints-removed.json`). The newer shopping centre and Costco stand on 2017 ground heights: needs checking.
- To add map cells: `city_plan` cells, tiles, streets, parking, lidar, aerial, `clean_found.py`, `clear_roads.py`, `decks.py` (from the measured roads in commit 5040268), then only the new cells through `city.py`: a full `city.py shapes` drops the river edits.
- Brick houses around Tower Grove Park (`grove` in `viewer/landmarks/defaults.js`, box GROVE in `scripts/defaults.py`): about 9000. The lidar had merged whole rows into one shape; `row()` cuts them into single houses about 9.4 m wide where the measured roofs dip. The cuts and the look are estimates. The same merging happens in the rest of the city (about 14000 shapes over 280 m2) and is not fixed there.
- Neighbourhood houses (`viewer/landmarks/hoods.js`, boxes HOODS in `scripts/defaults.py`, first box that fits counts): about 60000 houses in 13 looks. soulard (also Benton Park, McKinley Heights, Marine Villa, Hyde Park, Old North), lafayette, hill, dogtown, bungalow (Southampton, Bevo, Holly Hills, Penrose, Baden, Clifton Heights), tudor (St. Louis Hills, DeMun, the Moorlands), mansion (Central West End, Compton Heights, West End), frame (Maplewood), carondelet, ranch (Boulevard Heights), gate (Gate District), northside (Walnut Park), grove (Tower Grove, Dutchtown, O'Fallon, Fox Park, Forest Park Southeast, Fountain Park). Merged rows are cut to single houses there too. Looks come from one to four Street View visits per area; the boxes are drawn by hand. Needs checking: Old North, the Ville and Marine Villa (the visits hit empty lots), Compton Heights (hidden by trees).
- Street gateways (`viewer/landmarks/gateways.js`): the two GROVE signs over Manchester Avenue, the two Saint Louis University arches on Grand at West Pine Mall, and the fountain with its pavilions at Lindell. Needs checking: the exact spot of the GROVE signs (set by eye) and all sizes.
- Buildings of stadium size (list: every outline of about 17000 m2 and up). Done: the Dome with its highway sign (`viewer/landmarks/dome.js`). Needs checking: place of the sign.
- Large buildings with their own look (`viewer/landmarks/big-looks.js`, list `scripts/bigs.json`, shapes `python scripts/towers.py bigs.json big-shapes.js`): City Foundry and the blocks around it (19, with IKEA and the Ray-Carroll grain elevator), the Anheuser-Busch complex (36). Next: every other building above about 12000 m2, then smaller. Needs checking: heights of the buildings newer than 2017 (from floor counts), the inner courts of the brewery, the sides nobody can see from a street.
- Every building over 12,000 m2 now has its own look (99 more in `big-looks.js`, Galleria, casino, Costco, Targets, Chaifetz Arena, hospitals, Produce Row, Goodfellow, factories). Kits: `metal, panel, works, plain, saw, stacks, chimney`. After adding ids to `scripts/bigs.json`: `python scripts/towers.py bigs.json big-shapes.js new`. Seen from one side only; a few not seen at all (needs checking): Goodfellow buildings b to g, Hall Street north, Prescott docks, Southwest Avenue plant, Main Operations Building.
- **Buildings of 8,000 to 12,000 m²** (108, same files): hospitals, schools, garages, warehouses. Five could not be seen and say so in their notes. `panes` and `doors` now sit on the face of a `box` placed before them on the same wall.
- **Blocks rebuilt after the 2017 survey** (Market at Olive: Costco, Target): list the block in `data/city/new-sites.json` and run `python scripts/new_sites.py`, then `python scripts/city.py far`. It takes out the old lidar buildings and trees, paves around mapped drives, paints stalls and greens the building ground of the 2022 aerial. It also took out 123 lidar shapes elsewhere that a mapped drive runs through, and leaves out buildings mapped below ground. Paving, stalls and grass are laid out by rule, not measured; the ground height there is still from 2017 (needs checking). Run it again after city.py, lidar.py, overlaps.py or city_aerial.py.
- **Buildings of 5,000 to 8,000 m²** (211, same files): outline and roof heights are real, but the walls were NOT seen from the street. They are guessed from use, height and the public aerial, and every one says so in its notes. Four on the edge of the map were left out (no height or no aerial): w878939651, w532482176, w638164181, w638164192.
- **Tall buildings in Midtown and the Central West End** (56, `tower-looks.js`, ids in `scripts/towers.json`): walls drawn after the Street View sheets saved before the robot check. Griesedieck Hall and 3438 Russell could not be seen (guessed, their notes say so); the Neuroscience Research Building's height comes from its 11 floors. 3101 Olive Street is tagged with 11 floors but nothing that tall stands there, so it was left alone.
- **Tall buildings in Clayton** (43, same files): walls drawn after saved Street View sheets. The Forsyth garage, the block on Maryland Avenue and County Credit Union were not seen clearly, and only the lower floors of the Centene Plaza tower were; its 115 m height is a guess from 28 mapped floors (needs checking).
- **Reed Elementary** (`reed.js`): shape, walls and roof ridges from the 2017 lidar; entrance, doors and window counts are guesses.
- **Downtown Clayton, the blocks around the towers** (78, `big-looks.js`, ids in `scripts/bigs.json`): garages, offices, shops, apartments, Saint Joseph Church, City Hall, Meramec Elementary. A dozen follow saved Street View sheets; the rest have guessed walls and their notes say so. Not done: small buildings under 430 square metres, Park Tower Condominium (no height data), three new shapes the 2017 lidar does not show.
- **Clayton High School and the Center of Clayton** (`clayton-school.js`): rebuilt from the mapped outlines and every roof level in the lidar; east wing, stair tower and the Center's entrance after saved Street View. Not seen: the courtyard, the west side and the pool side. The glass front beside the Center's entrance is newer than the lidar, so its height is a guess.
- **Street View by script is over**: on 2026-12-27 Google answered with a robot check. Do not try to get past it. Use the aerials and open map data, or pictures the owner sends.
- Anheuser-Busch Brew House redone (`viewer/landmarks/brewhouse.js`): clock tower, granite base, eagle, year stones, entrance wing. 17 neighbors toward the river, south of Arsenal and at Cherokee added to `big-looks.js`. Not seen: the Arsenal buildings behind the wall (still default types), the south and west sides of the Brew House.
- Default types for buildings without a name (`viewer/landmarks/types.js`, `nameless` in `scripts/defaults.py`): 19 types (colonial, cape, split-level, foursquare, modern and duplex houses, garages, sheds, shelters, storefronts, small shops, strip malls, big boxes, low offices, walk-ups, garden apartments, halls, metal sheds, brick factories), and rows cut into single houses in the whole city. The type is a guess from size, height, the street and how many houses stand around; needs checking against real places. After changing a landmark key run `python scripts/defaults.py` again.
- Enterprise Center and Ballpark Village with the PwC Pennant Building, the plaza building and the round barn (`viewer/landmarks/arena.js`). Needs checking: heights of the Pennant and plaza buildings (newer than the lidar).
- America's Center (`viewer/landmarks/convention.js`): curved front, corner tower, halls, north wing with the SAINT LOUIS letters. Needs checking: height of the north wing, docks.
- Missouri Botanical Garden (`viewer/landmarks/garden.js`, `garden-data.js`, `scripts/garden.py`): thirteen buildings, and the Japanese Garden with its bridges (you can walk over them), planting, lanterns and raked gravel. Tree kinds there follow Street View by eye. Needs checking: visitor center, Lehmann Building, teahouse, plum arbor.
- Eight kinds of trees across the whole map (`viewer/trees.js`: oak, sycamore, column, cone, pine, maple, willow, round). No source names the species, so `treeKind()` guesses from street, river bank and measured height.
- Default models for 27 common kinds of places (churches, schools, petrol stations with pump canopies, shops of many kinds, flats, lofts, hotels, offices, clinics, car parks, warehouses, libraries and more): about 3000 buildings. `scripts/defaults.py` finds them by name and tags and writes `data/derived/defaults.json`; `viewer/landmarks/defaults.js` builds each to its own outline and height, facing the nearest street. Looks are illustrative. Run the script again after adding map cells or landmarks.
- Tall buildings (over ten floors): the 53 downtown ones are modeled. `scripts/towers.json` lists them, `scripts/towers.py` (needs shapely) writes their measured tiers to `viewer/landmarks/tower-shapes.js`, their look is in `tower-looks.js`, the builder in `towers.js`. Midtown, Central West End and Clayton are still to do.
- Ladue Middle School and its administration building are modeled (viewer/landmarks/ladue-middle.js). The diagonal west wing and the east addition are newer than the 2017 lidar and the Street View pictures: their height and look are guesses, needs checking.
- NEXT, asked by the owner on 2026-12-26: hand model ALL buildings above ten floors, Clayton included (about 160; downtown first, then Midtown and Central West End, then Clayton).
- Double-deck highways: `stacked()` in `scripts/decks.py` gives the lidar height to the upper road (by map layer) and puts the lower one a clearance below. Westbound I-64 by 14th Street has no bridge tag in OpenStreetMap; `TAGS` puts that right (seen in Street View: westbound is the top deck).
- Loading without freezes: `buildCell` and texture painting (`bakeSteps` in `surfaces.js`) work a few milliseconds at a time. On the ground only landmarks within 1.5 km (tall ones 9 km) and the nearest 14 detailed cells are built. Shader compile logs are read only with `?check` in the address.
- Street furniture (`viewer/props.js`, placed by `roads.js`): traffic lights where three or more main road arms meet, stop signs, name posts, hydrants, benches, bins, mailboxes. **Placed by rule, not at their real mapped positions.**
- Clear roads: `roads.js` stops kerbs, lines, sidewalks and railings inside other roads. `python scripts/clear_roads.py` (`--check` only counts) removed 93 lidar-found shapes that stood on roads (reasons in `footprints-removed.json`) and writes `passages.json`: buildings that really reach over a street get an opening.
- Overlaps: `python scripts/overlaps.py` (`--check` only lists) writes `overlaps.json`, 569 shapes that stood inside another building and are now left out. Crossing roads lie a few millimetres apart so they don't flicker.
- Ramps: `decks.py` now rounds the grade changes (`smooth`).
- Gateway Transportation Center height is an estimate (6 m): the lidar had measured the ramps above it.
- `viewer/houses.js`: ordinary houses with pitched roofs get clean shingles in a colour read from the cell's own aerial picture when the cell loads (trees and deep shade left out; hidden roofs borrow a neighbour's colour). Pools that show clearly are drawn. Walls can't be seen from above: suburban brick or siding is a guess by neighbourhood and roof colour, and the info panel says so. Flat roofs still show the aerial. Not done: driveways, porches, eaves.
- Fly mode: WASD moves the way the camera faces, Q and E go down and up, Shift is faster (`flyKeys` in `main.js`).

**Moved to the very end by the owner: Ladue High School.** Unfinished, untested code is on the local branch `ladue-wip`, not on GitHub: outside, rooms, walk-in support (`landmarks/enter.js`, `openUp` and `floorAt` in `main.js`, wall heights in `walk.js`), ground levelling (`level` in `terrain.js`) and indoor materials. Do the outside first, then the inside, then the detailed field (blue RAMS and LADUE end zones, ram at midfield, red track, blue stand, brown-roofed stadium building). From the owner: the main glass entrance is on the south, the big stairs with wood benches are just inside it, the library is up the stairs directly on the left, and the cafeteria is in the north-east. All other room positions are our own guess.

## Next task in detail: Washington University

Campus box in local metres: x -10880 to -9500, y 1880 to 2590. List it with `python tools/buildings.py -10880 1880 -9500 2590` (gives id, name, size, wing width, lidar height).

Two openly licensed photos on Wikimedia Commons were looked at: `File:Brookings.jpg` and `File:Ridgley Hall - West Brookings Quadrangle at Washington University in St. Louis.jpg`. What they show:

- **Stone**: warm red-brown to rose granite in rough, uneven blocks, with darker and paler blocks mixed. Trim is pale limestone, cream to light grey. `surfaces.js` already has a `rose` granite; check it against the photos, because the colour is the owner's main complaint.
- **Roofs**: grey-green slate, long low ridges, tall red-brown chimneys with stone caps.
- **Brookings Hall** (`w44076778`, courtyard side): four octagonal towers with stone corner blocks and pale battlemented tops around a central block; pointed arch passage with a carved stone band above; two tall stone-mullioned windows; round clock over them; battlements; flags on two towers. Two-storey wings either side with grouped white-framed windows in stone surrounds, a stone band between floors, dark downpipes.
- **Ridgley Hall**: open arcade of round arches in limestone at ground level with round medallions between arches; tall paired stone-mullioned windows above in granite; battlemented limestone parapet; central bay with paired columns and a curved pediment.
- **Quad**: brick paths in red herringbone, lawns, stone benches, double-globe lamp posts on reddish posts.

Order: Brookings and its quad (Cupples I, Busch, Ridgley, Duncker/Eads, Holmes Lounge), Graham Chapel, Olin Library, Danforth University Center, Mallinckrodt, Simon, Seigle, Anheuser-Busch Hall, the East End (Weil, Sumers Welcome Center, Kemper, Jubel, McKelvey, Schnuck Pavilion), then the South 40 houses. Weil, Jubel and McKelvey were built after the 2017 lidar flight, so their heights must be estimated and marked as such.

A workable method: a shared Gothic wall-and-roof builder fed by the mapped outline. For wings of even width, `k.prism('slate', offset(ring, .4), eave, ridge, { top: offset(ring, -wing / 2) })` gives a correct hipped roof; add gables, towers and chimneys by hand on top.

After adding a landmark's `keys` to `list-city.js`, run:
`python -c "import sys;sys.path.insert(0,'scripts');import pilot;pilot.outlines()"`
or the automatic building will stay on top of the hand-made one.

## Known gaps

- Zoo, not yet checked against photos: Grizzly Ridge; fronts of the Herpetarium and Primate House; hippo, rhino, cheetah, hyena and painted dog yards; elephants, big cats and antelope still look like toys; several generic buildings.
- Loop: LOCAL on Delmar, The Link and Everly have heights estimated from storeys. `LOOP NOODLE HOUSE`, `KINGSIDE EXPRESS`'s awning, `REVOLVING SUSHI` wording and window posters are our reading of blurry frames or invented; check before treating as fact. The south kerb between Skinker and the Pageant shows pale aerial patches next to the pavement.
- Loop, not in the video: the block east of 6099 Delmar, side streets and the backs of buildings.
- Most evidence records still have an empty `date_checked`. `verify.py` lists them as warnings, not errors.
- Memory: zoo plus Loop plus downtown in one visit used about 2.4 GB in the test browser. Freeing far landmarks in `tickMarks()` would help.

## Tools

- `tools/render.mjs`: pictures from any camera. Frames: `world`, `zoo`, `loop`, `campus`. Example from the last check: `node tools/render.mjs pictures "salt-smoke loop -256,-4,2.6 -252,20" "penguins zoo -42.5,130.5,2.4 -53,146"`. Settings: `CHROME` = browser path, `SOFTWARE=1` = no graphics card, `URL` = other address.
- `tools/buildings.py`: list mapped buildings in a box with heights.
- `scripts/` rebuilds the data (see `BUILD.md`). `data/raw/lidar` (5 GB), `data/raw/city` and `data/raw/overpass` are left out of the zip; the scripts download them again when needed. `data/raw/zoo`, `business.json` and `rail.json` are included.

## Modelling notes that save time

- `k.at(u, v, fn)` puts everything inside `fn` at the ground height of that point. Use it for every separate object on hilly sites.
- `face(k, u, v, y, dir, s => ...)`: in `s`, +x runs along the wall and -v points out of it. `dir` is the way the wall faces: 0 east, 90 north, -90 south.
- `k.sphere` scale order is across, up, depth. Signs wider than 6 times their height stretch.
- Very large models: set `k.big = true` right after `new Kit()`, or building them can run out of memory.
- Loose triangles from `k.tri` should sit inside `k.part(() => ...)` so the distance rules know their size.
- `k.mute = .82` softens flat paint and awning colours; without it they come out too bright.
- An unknown material name prints "skipped: no material called ..." in the console.
- New material that is not a plain wall: add its name to the exclusion list next to `weather(m)` in `surfaces.js`, or it gets rain streaks.
