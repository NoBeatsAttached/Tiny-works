# Tiny Works

A cozy idle factory game that runs in the browser. Tap to get going, hire helpers to automate, and grow six districts: Toy Town, Sugar Harbor, Chocolate Jungle, Robot Canyon, Monster Carnival and Space Station.

![Space Station](screenshots/space-r5.jpg)

## Play

Open `index.html` in a browser, or use `share/Tiny Works.html`, which is the whole game in one file. There is nothing to install.

Progress is saved in your browser. Use Settings to back it up or move it to another device.

## Develop

Plain JavaScript, with the art drawn on canvas and the music generated in code. No libraries and no build step.

- `js/data.js`: districts, stations and prices
- `js/engine.js`: game rules and saving
- `js/world*.js`: art for each district
- `js/ui.js`, `css/style.css`: interface
- `js/audio.js`: music and sounds
- `dev/tests.html`: engine tests (serve the folder with `python -m http.server`)
- `dev/build.py`: packs the game into `share/`
