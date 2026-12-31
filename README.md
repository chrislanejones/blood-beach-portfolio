# Blood beach portfolio

Portfolio home page of Chris Lane Jones, forward deployed developer. A 3D beach at a blood-red dusk: scroll to move the camera, read the message in the sand, then step into the lifeguard tower for the case file.

[View the live portfolio on Vercel](https://blood-beach-portfolio.vercel.app/)

Plain HTML and JavaScript modules, no build step. It needs WebGL 2 and an internet connection (three.js comes from jsDelivr, fonts from Google Fonts).

## Run it

Browsers block modules opened straight from disk, so serve the folder:

    python3 -m http.server 8000

Then open http://localhost:8000.

## Files

- `index.html`: page, styles and loading screen
- `scene.js`: beach, sea, tower, camera
- `people.js`: skin, cloth and hair
- `glsl.js`: shared shader code
- `dossier.js`: police paperwork
- `radio.js`: radio sound
- `page.js`: tickers and the scroll orb
- `assets.json`: figures and textures. Meshes with a `topology` key share the corresponding UVs and triangle indices from the top-level `topology` table.
- `photo.jpg`: photo in the case file

## Credits

- [three.js](https://threejs.org), MIT
- Figures, skin and hair from [MakeHuman](http://www.makehumancommunity.org), CC0
- Fonts from Google Fonts
