# Apex Outlaws

A 3D motorcycle combat racer for desktop and mobile browsers, inspired by the classic **Road Rash** series.

Weave through oncoming traffic, pull alongside a rival to steal their chain, and outrun the highway patrol. Race solo, ride as far as you can in Endless Ride, or invite friends to a private race.

[Quick start](#quick-start) · [Multiplayer](#multiplayer) · [PC and phone cross-play](#pc-and-phone-cross-play) · [Controls](#controls) · [Tracks](#tracks) · [Riding tips](#riding-tips) · [Development](#development)

<p align="center">
  <img src="docs/pacific-coast.gif" alt="A rider on the red VXR 950 speeds across a steel bridge on Pacific Coast at sunset">
</p>

## Quick start

Use a WebGL 2 browser with an internet connection to load Three.js and its addons from jsDelivr. **Playing on a phone?** Follow the [cross-play setup](#pc-and-phone-cross-play) to join a PC-hosted game without installing an app.

The single HTML file includes the Blender-built bikes, riders, traffic, garage, and scenery for all five courses. **You don't need Blender or a separate asset download to play.**

| Mode | Riders | Objective |
| --- | --- | --- |
| Start Race | You and 12 AI rivals | Finish 5 km, earn cash, and upgrade your bike. |
| Endless Ride | You and a rotating field of rivals | Rack up distance and knockdowns without a finish line or police. |
| Multiplayer | 2–4 people and 0–9 bots | Race 5 km on stock bikes with live standings and a shared finish order. |

### Play solo on PC

1. Download [index.html](index.html) using GitHub's **Download raw file** button, or choose **Code → Download ZIP** and extract the project.
2. Open `index.html` in your browser. No installation or server is needed. Click or press a key to focus the game and enable audio.
3. Press <kbd>Enter</kbd> to race on **Pacific Coast** at **Pro** difficulty, or choose **Race Setup** to change the track and difficulty.

To compare with the original graphics, append `?models=classic` to the file or server URL, for example [http://127.0.0.1:8787/?models=classic](http://127.0.0.1:8787/?models=classic). Put it **before** any `#join=` code. This changes only your view, so both graphics modes can race together. If a model pack cannot load, the game uses the original geometry for the affected objects.

## Multiplayer

Mix **2–4 players on PCs and phones** in one room, with up to **9 optional bots**. Only the computer running the server needs the full project and [Node.js 20 or newer](https://nodejs.org/).

### Host a race

In the folder containing `package.json`, run:

```sh
npm ci --omit=dev
npm start
```

1. Open [http://127.0.0.1:8787](http://127.0.0.1:8787) and select **Multiplayer → Create room**.
2. Pick a track, difficulty, and bot count. Choose **Off** for a humans-only race.
3. Select **Copy invite** (**Copy link** on touchscreens) and send the link to your friends.
4. Once all guests have selected **Ready up**, choose **Start race**. The countdown waits for every device to load the grid.

Keep the terminal open while racing. Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to stop the server and `npm start` to run it again. The host reads `index.html` at startup, so after an update, restart it between races and reload the game on each device.

### Join a race

Open the invite, enter an optional rider name, then select **Join room → Ready up**. If you only have a six-character code, open the **same server** as the host and enter it under **Multiplayer**. From a local copy of `index.html`, also enter the host's HTTP or HTTPS address in **Race server**.

### PC and phone cross-play

1. **On the PC**, [host a race](#host-a-race) and send the invite to a phone on the same network.
2. **On the phone**, open the invite in a WebGL 2 browser such as Chrome for Android or Safari for iPhone. The link fills in the room code. Tap **Join room → Ready up**.
3. **Back on the PC**, select **Start race**. The PC rider uses the [keyboard](#keyboard). The phone rider can turn sideways for a wider view and tap **Auto gas** to keep a thumb free for [combat](#touch).

The phone renders the race locally. The touch profile targets 30 fps at up to 960 × 540, with smaller shadows and textures and no live road reflections or bloom. Performance depends on the device. The PC keeps its own graphics settings.

> [!IMPORTANT]
> `localhost` and `127.0.0.1` only work on the host PC. If the invite doesn't open, find the **Same network** address in the host terminal. Open that address on the other device, select **Multiplayer**, and enter the six-character room code. If the terminal lists several addresses, choose the one on the network you share.

<details>
<summary><strong>Playing across different networks or troubleshooting a connection</strong></summary>

- **Same network:** Check that guest Wi-Fi isolation is off and that the host firewall allows Node.js on the trusted private network. The server listens on `0.0.0.0:8787` by default. Set `HOST` or `PORT` to override it.
- **Different networks:** Use a shared private VPN address or run the project on a reachable Node.js host. Use `npm ci --omit=dev` to install and `npm start` to serve the game. Share the reachable URL and room code.
- **HTTPS hosting:** Forward `/` and WebSocket upgrades on `/race` to the same Node.js process, preserving the `Host` header. HTTPS clients use `wss://` automatically. GitHub Pages alone cannot run the multiplayer server.
- **Room not found:** Check the server and code. Rooms live in memory and disappear when the server restarts.

</details>

### Room rules

- **Starting grid:** At least two humans must join. Bots do not count toward that minimum. Changing the setup clears guest readiness.
- **Equal performance:** All human riders race stock bikes with their own color and number. Garage upgrades stay in solo play. Multiplayer never awards or deducts solo cash.
- **Pausing:** Press <kbd>P</kbd> on a keyboard or tap **Pause** on a phone. Your bike coasts, but the race continues. To leave, press <kbd>B</kbd> while paused or tap **Quit race**.
- **Reconnecting:** A dropped connection reserves your seat for 20 seconds while the same tab retries. If the host rider leaves, another rider takes over. The server must stay running.
- **Finish:** Once the first human finishes, the others have up to 45 seconds, subject to a five-minute race limit. Getting busted ends only that rider's race. The host can **Return to lobby** for a rematch with the same code.

## Controls

### Touch

| Action | Touch control |
| --- | --- |
| Steer or lean | Hold an arrow. Slide up to **Lean** for a sharper turn, or across to switch direction. |
| Accelerate or coast | Hold **Gas** or tap **Auto gas** to keep accelerating. Tap **Auto gas** again to coast. |
| Slow down or boost | Hold **Brake** to override the throttle, or hold **Nitro** to boost on asphalt. |
| Fight | Tap **Punch** to strike, steal a weapon, or swing it. **Backhand** and **Kick** are separate attacks. |
| Change view | Tap the camera icon to switch between chase and helmet views. |

Pausing, switching apps, or rotating the phone clears held touches and turns off **Auto gas**. After switching back to the game, tap **Resume** before accelerating again.

### Keyboard

Both keyboard layouts work at the same time. Hold the throttle while steering and tap an attack key for each strike.

| Action | Original | Modern |
| --- | --- | --- |
| Accelerate / brake | <kbd>↑</kbd> / <kbd>↓</kbd> | <kbd>W</kbd> / <kbd>S</kbd> |
| Steer left / right | <kbd>←</kbd> / <kbd>→</kbd> | <kbd>A</kbd> / <kbd>D</kbd> |
| Lean sharply left / right | <kbd>Home</kbd> / <kbd>Page Up</kbd> | <kbd>Q</kbd> / <kbd>E</kbd> |
| Punch, steal, or swing a weapon | <kbd>Insert</kbd> or <kbd>Numpad 0</kbd> | <kbd>J</kbd> or <kbd>Z</kbd> |
| Backhand | <kbd>Space</kbd> | <kbd>K</kbd> or <kbd>X</kbd> |
| Kick | <kbd>Enter</kbd> | <kbd>L</kbd> or <kbd>C</kbd> |
| Nitro | <kbd>N</kbd> | <kbd>Left Shift</kbd> |
| Pause / resume | <kbd>P</kbd> | <kbd>Esc</kbd> |

| Shortcut | Action |
| --- | --- |
| <kbd>V</kbd> | Switch between chase and helmet cameras. The helmet view includes a dashboard and rear-view mirrors. |
| <kbd>F</kbd> / <kbd>M</kbd> | Toggle fullscreen / mute. |
| <kbd>R</kbd> | Switch between the default 1080p cap and native resolution, subject to GPU limits and a 2× pixel-ratio cap. |
| <kbd>P</kbd> then <kbd>B</kbd> | Leave the race and return to the menu. |

In the main menu, use <kbd>↑</kbd>/<kbd>↓</kbd> or <kbd>W</kbd>/<kbd>S</kbd> to select, <kbd>Enter</kbd> to confirm, and <kbd>Esc</kbd> to go back.

| Chase camera · Redwood Run | Helmet camera · Neon Harbor |
| :---: | :---: |
| ![The rider pulls alongside a rival and steals their chain on a forest bend](docs/redwood-run.gif) | ![The rider leans into a turn on a wet city street, with the speedometer and mirrors in view](docs/neon-harbor.gif) |

## Tracks

In **Race Setup**, use up/down to select a course and left/right to choose **Street**, **Pro**, or **Outlaw**. Each 5 km course has two lanes spanning 13.5 m. **Next Race** advances to the next course; **Retry** keeps the current one.

| Course | What to watch for |
| --- | --- |
| Pacific Coast | Sweeping bends, cliffside bridges, and a lighthouse overlooking the ocean. |
| Redwood Run | Linked bends and misty crests beneath the forest lookout. |
| Redstone Canyon | Tight turns through sandstone arches. Brake before the bend. |
| Glacier Pass | Low grip and steep descents beneath the cable cars. |
| Neon Harbor | Heavy traffic on a wet expressway past dock cranes and an observation wheel. |

## Riding tips

**Combat.** Time your punch, kick, or backhand to land as the bikes draw level. When you're close alongside and both doing at least **40 km/h**, a square hit can knock either rider off in one blow. Glancing hits stagger the rider instead. Simultaneous unarmed strikes clash.

**Gold rider tag.** Tap **Punch** when you see **Strike**. If the tag says **Steal**, that punch takes the rival's weapon instead. Tap **Punch** again when you see **Swing**. A single hit with a chain or club unseats a rider, and the chain reaches farther.

**Red warning.** Steer in the direction shown by **Dodge left** or **Dodge right**. If you're boxed in and see **Counter!**, try a quick backhand before the blow lands. Even on **Street**, bots can dodge, knock you off, and fight each other. Only rivals you knock down count toward your solo bonus.

**Recovery.** There is no player health bar. After a fall you lose your weapon. The camera follows your rider as they spot the motorcycle, sprint over, lift it, and remount. The race keeps moving during the 2.8-second recovery. Hold the throttle to accelerate as soon as you're back on. On dirt, keep the throttle open and steer back onto the asphalt. The shoulder slows you toward 60 km/h and disables nitro.

**Police.** Pursuits start at 1.5 km and 3.5 km, targeting the leading human in multiplayer. Get 150 m ahead or knock the officer down to escape. Riding alongside below 80 km/h fills the arrest meter in four seconds. Reach 80 km/h to drain it. You cannot attack the officer below 20 km/h, and at 5 km/h or less an officer alongside can arrest you immediately unless you're down or shielded.

### Bike Garage

Inspect the VXR 950 on the workshop turntable. On a keyboard, hold <kbd>A</kbd> or <kbd>D</kbd> to rotate it yourself.

Solo races pay **\$1,000** for first place, minus **\$75** per position, plus **\$100** per knockdown. Getting busted forfeits the payout and costs up to **\$200** in repairs. Cash and upgrades are saved in the browser's local storage.

| Upgrade | Starting value | Each of five levels adds |
| --- | --- | --- |
| Engine | 190 km/h | 15 km/h of top speed |
| Armor | 2 seconds of remount protection | 0.5 seconds of protection and reduced impact from hits |
| Nitro | 4 seconds | 1 second of boost capacity |

## Development

Python scripts build the 3D models in **Blender**. **Three.js** renders them with WebGL 2 and drives the suspension, rider joints, moving landmarks, lighting, reflections, and weather. The browser generates the surface textures, decals, gauges, particles, and **Web Audio** effects. The GIFs in [docs/](docs/) are gameplay recordings for this README only.

Install the full toolchain with Node.js 20 or newer:

```sh
npm ci
npm run build
npm test
npm start
```

**Edit the source, not `index.html`.** [build.mjs](build.mjs) bundles the client, CSS, and compressed GLBs into one HTML file. Only Three.js and its addons load from the CDN. After client changes, rebuild, restart any running host, and commit the regenerated `index.html` alongside the source.

| Path | Responsibility |
| --- | --- |
| [src/main.js](src/main.js) · [src/ui/](src/ui/) | Game loop, menus, garage, lobby, and HUD |
| [src/input.js](src/input.js) · [src/touch.js](src/touch.js) · [src/touch.css](src/touch.css) | Keyboard input, multi-touch controls, and phone layouts |
| [src/tracks.js](src/tracks.js) · [src/config.js](src/config.js) | Course geometry, grip, difficulty, road dimensions, and rider roster |
| [src/race/](src/race/) | Handling, suspension, rider poses, combat, AI, traffic, and police |
| [src/render/](src/render/) · [src/audio.js](src/audio.js) | Model loading, animation, classic models, lighting, reflections, cameras, and sound |
| [tools/blender/](tools/blender/) · [assets/](assets/) | Blender Python source and nine self-contained GLB packs |
| [src/network/](src/network/) | WebSocket client, reconnection, and snapshot interpolation |
| [server/](server/) | HTTP host, private rooms, race simulation, and results |
| [test/](test/) | Embedded model checks, seeded races, combat, and multiplayer sessions with real WebSocket clients |

In multiplayer, browsers send controls rather than positions or scores. The server simulates the race at **90 Hz** and sends **30 snapshots per second**. Each browser interpolates those snapshots for its own camera. After graphics changes, also check the starting grid, both cameras, combat, and course transitions in a browser.

### Rebuilding the 3D world

Normal builds use the included GLBs. To edit geometry, change the Blender Python source and run the [world exporter](tools/blender/export_world.py) from the project root with **Blender 4.5 LTS** on your path:

```sh
blender --background --python-exit-code 1 --python tools/blender/export_world.py
npm run build
npm test
```

With Python 3.11 and the official `bpy` 4.5 LTS package, use `python tools/blender/export_world.py` instead of the first command. No manual scene editing is required. To rebuild just one group, substitute its script below.

| Exporter | Models |
| --- | --- |
| [export_player.py](tools/blender/export_player.py) | VXR 950 bodywork and articulated rider |
| [export_bikes.py](tools/blender/export_bikes.py) | Rival and patrol variants, running gear, equipment, cockpit, and distance models |
| [export_traffic.py](tools/blender/export_traffic.py) | Fastback, GT, utility vehicle, freight truck, rolling axles, and distance models |
| [export_scenery.py](tools/blender/export_scenery.py) | Vegetation, rock formations, buildings, and streetlights |
| [export_structures.py](tools/blender/export_structures.py) | Bridges, galleries, sandstone arches, and course landmarks |
| [export_stage.py](tools/blender/export_stage.py) | Road, markings, barriers, signs, finish gantry, horizon, sea, and workshop |

The [road renderer](src/render/road-kit.js) bends a reusable **180 m** Blender section along the same curves, hills, and banking used by the simulation. Four sections stay loaded at a time, including in Endless Ride. Repeated scenery shares geometry, and distant riders and vehicles switch to lighter meshes.

Keep the exported node names, pivots, and material slots in sync with [the renderer](src/render/). [The loader](src/render/assets.js) reads gzip-compressed GLBs directly from the HTML. The build rejects external model resources, and the asset tests check embedded bytes, the **4 MiB** HTML budget, road seams and texture alignment, and vehicle fit.
