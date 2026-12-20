# Career Metro

[Explore the interactive CV](https://sebastian-career-metro.verdantbobcat8.chatgpt.site)

Sebastian Coteanu’s portfolio as a miniature metro network. M1 follows five software engineering roles, and M2 connects two stops at the University of Bucharest. Choose a station to see the details or start a guided tour.

[![Career Metro in daylight](dist/views/0-0.webp)](https://sebastian-career-metro.verdantbobcat8.chatgpt.site)

## Run locally

The static site is in `dist/`. The browser loads Three.js, fonts and media from that directory. No build, API key or backend is needed. From the repository root, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000/). Use a static HTTP server so the browser can load the JavaScript modules.

## Explore the map

- Drag to rotate the 3D view. Pinch or scroll to zoom.
- Choose a marker or use the arrow keys to visit a station. Press `M` for the station list.
- Press `F` for fullscreen. Tap the map to bring the controls back.
- Switch between daylight and evening using the sun or moon button.

Without WebGL 2, the site uses pre-rendered views with zoom, pan and station navigation. The site also respects reduced motion preferences.

## Project layout

- [Station content](dist/content.js) contains the work history and education entries.
- [Service](dist/service.js), [tracks](dist/rail.js) and [passengers](dist/passengers.js) control train schedules, car positions and boarding.
- [City](dist/city.js) and [tunnels](dist/tunnels.js) build the landscape around the tracks.
- [Offline rendering](offline/) contains optional tools for regenerating fallback assets. These require additional dependencies including `@napi-rs/canvas`, a C++17 compiler with OpenMP, Embree 4, libwebp and FFmpeg. The checked-in assets are ready to serve.

## Tests

With Node.js 22 or later, run

```sh
node --test tests/*.mjs
```

The tests cover train direction, station stops, boarding, reduced motion and clearance between the trains and the scenery.

## Third-party notices

[Three.js](dist/three.LICENSE.txt) and [Inter](dist/inter.LICENSE.txt) are distributed with their respective license notices.
