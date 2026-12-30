# Apex Outlaws

A 3D motorcycle combat racer for desktop browsers, inspired by the classic **Road Rash** series.

Weave through oncoming traffic, pull alongside a rival to steal their chain, and outrun the highway patrol. Race solo, ride as far as you can in Endless Ride, or invite friends to a private race.

[Quick start](#quick-start) · [Multiplayer](#multiplayer) · [Controls](#controls) · [Tracks](#tracks) · [Riding tips](#riding-tips) · [Development](#development)

<p align="center">
  <img src="docs/pacific-coast.gif" alt="A rider on the red VXR 950 speeds across a steel bridge on Pacific Coast at sunset">
</p>

## Quick start

**Solo play needs no installation or server.** Use a desktop keyboard and a WebGL 2 browser such as Chrome, Edge, or Firefox. Keep an internet connection available to load Three.js and its addons from jsDelivr.

1. Download [index.html](index.html) using GitHub's **Download raw file** button, or choose **Code → Download ZIP** and extract the project.
2. Open `index.html` in your browser. Click or press a key to focus the game and enable audio.
3. Press <kbd>Enter</kbd> to race on **Pacific Coast** at **Pro** difficulty, or choose **Race Setup** to change the track and difficulty.

| Mode | Riders | Objective |
| --- | --- | --- |
| Start Race | You and 12 AI rivals | Finish 5 km, earn cash, and upgrade your bike. |
| Endless Ride | You and a rotating field of rivals | Rack up distance and knockdowns without a finish line or police. |
| Multiplayer | 2–4 people and 0–9 bots | Race 5 km on stock bikes with live standings and a shared finish order. |

## Multiplayer

Only the **host** needs the full project and [Node.js 20 or newer](https://nodejs.org/). Other riders just need a browser and the invite link.

### Host a race

In the folder containing `package.json`, run:

```sh
npm ci --omit=dev
npm start
```

1. Open [http://127.0.0.1:8787](http://127.0.0.1:8787) and select **Multiplayer → Create room**.
2. Pick a track, difficulty, and bot count. Choose **Off** for a humans-only race.
3. Select **Copy invite** and send the link to your friends.
4. Once everyone has selected **Ready up**, choose **Start race**. The countdown waits for every PC to load the grid.

Keep the terminal open while racing. On subsequent runs, just use `npm start`. Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to stop the server.

### Join a race

Open the invite, enter an optional rider name, then select **Join room → Ready up**. If you only have a six-character code, open the **same server** as the host and enter it under **Multiplayer**. From a local copy of `index.html`, also enter the host's HTTP or HTTPS address in **Race server**.

> [!IMPORTANT]
> `localhost` and `127.0.0.1` only work on the host PC. For another PC on the same network, use the **Same network** address printed in the terminal. If the host has several network adapters, choose the address on the network you share.

<details>
<summary><strong>Playing across different networks or troubleshooting a connection</strong></summary>

- **Same network:** Check that guest Wi-Fi isolation is off and that the host firewall allows Node.js on the trusted private network. The server listens on `0.0.0.0:8787` by default. Set `HOST` or `PORT` to override it.
- **Different networks:** Use a shared private VPN address or run the project on a reachable Node.js host. Use `npm ci --omit=dev` to install and `npm start` to serve the game. Share the reachable URL and room code.
- **HTTPS hosting:** Forward `/` and WebSocket upgrades on `/race` to the same Node.js process, preserving the `Host` header. HTTPS clients use `wss://` automatically. GitHub Pages alone cannot run the multiplayer server.
- **Room not found:** Check the server and code. Rooms live in memory and disappear when the server restarts.

</details>

### Room rules

- **Starting grid:** At least two humans must join. Bots do not count toward that minimum. Changing the setup clears guest readiness.
- **Equal performance:** Garage upgrades stay in solo play. Multiplayer never awards or deducts solo cash.
- **Pausing:** Switching windows or pressing <kbd>P</kbd> pauses your controls, not the race. Your bike coasts until you resume.
- **Reconnecting:** A dropped connection reserves your seat for 20 seconds while the same tab retries. If the host rider leaves, another rider takes over. The server must stay running.
- **Finish:** Once the first human finishes, the others have up to 45 seconds, subject to a five-minute race limit. Getting busted ends only that rider's race. The host can **Return to lobby** for a rematch with the same code.

## Controls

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

In the main menu, use <kbd>↑</kbd>/<kbd>↓</kbd> or <kbd>W</kbd>/<kbd>S</kbd> to select, <kbd>Enter</kbd> to confirm, and <kbd>Esc</kbd> to go back. In the garage, hold <kbd>A</kbd> or <kbd>D</kbd> to rotate the bike.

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

**Combat.** Pull alongside before striking. A hit only lands if the glove, boot, or weapon makes contact, so a well-timed lean can dodge it. Punch an armed rival to steal their weapon. Chains reach farther than clubs. A crash costs you the weapon.

**Recovery.** There is no player health bar. After a fall, your rider gets up, sprints back, and remounts in 2.8 seconds. Hold the throttle to accelerate as soon as you're back on. On dirt, keep the throttle open and steer back onto the asphalt. The shoulder slows you toward 60 km/h and disables nitro.

**Police.** Pursuits start at 1.5 km and 3.5 km, targeting the leading human in multiplayer. Get 150 m ahead or knock the officer down to escape. Riding alongside below 80 km/h fills the arrest meter in four seconds. Reach 80 km/h to drain it. You cannot attack the officer below 20 km/h, and at 5 km/h or less an officer alongside can arrest you immediately unless you're down or shielded.

### Bike Garage

Solo races pay **\$1,000** for first place, minus **\$75** per position, plus **\$100** per knockdown. Getting busted forfeits the payout and costs up to **\$200** in repairs. Cash and upgrades are saved in the browser's local storage.

| Upgrade | Starting value | Each of five levels adds |
| --- | --- | --- |
| Engine | 190 km/h | 15 km/h of top speed |
| Armor | 2 seconds of remount protection | 0.5 seconds of protection and reduced impact from hits |
| Nitro | 4 seconds | 1 second of boost capacity |

## Development

The game uses JavaScript, **Three.js** with WebGL 2, and **Web Audio**. The bikes, riders, scenery, textures, and sound effects are generated in code. The GIFs in [docs/](docs/) are gameplay recordings for this README only.

Install the full toolchain with Node.js 20 or newer:

```sh
npm ci
npm run build
npm test
npm start
```

**Edit the source, not `index.html`.** [build.mjs](build.mjs) uses esbuild to bundle the client and inline its CSS into [src/template.html](src/template.html). After client changes, rebuild, restart any running host, and commit the regenerated `index.html` alongside the source.

| Path | Responsibility |
| --- | --- |
| [src/main.js](src/main.js) · [src/ui/](src/ui/) | Game loop, menus, garage, lobby, and HUD |
| [src/tracks.js](src/tracks.js) · [src/config.js](src/config.js) | Course geometry, grip, difficulty, road dimensions, and rider roster |
| [src/race/](src/race/) | Handling, suspension, rider poses, combat, AI, traffic, and police |
| [src/render/](src/render/) · [src/audio.js](src/audio.js) | Procedural models, lighting, reflections, spray, cameras, and sound |
| [src/network/](src/network/) | WebSocket client, reconnection, and snapshot interpolation |
| [server/](server/) | HTTP host, private rooms, race simulation, and results |
| [test/](test/) | Seeded race simulations, real WebSocket clients, and multiplayer lifecycle tests |

In multiplayer, browsers send controls rather than positions or scores. The server simulates the race at **90 Hz** and sends **30 snapshots per second**. Each browser interpolates those snapshots for its own camera. After graphics changes, also check the starting grid, both cameras, combat, and course transitions in a browser.
