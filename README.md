# kolamo-site

The landing page for [Kolamo](https://github.com/diwakarss/kolamo), served at https://kolamo.app.

Plain HTML, CSS and JavaScript. No libraries, no fonts or images to download, and no build step to deploy.

## Layout

- `site/`: the page as it is served. Deploy this folder as it stands.
- `site-src/`: readable sources of the guitar, sourdough and SQL tools. `site/tools/kolam.js` is written by hand and has no source here.

## Working on it

Preview:

```
python -m http.server 5240 --bind 127.0.0.1 --directory site
```

After changing anything in `site-src/`, rebuild the minified tools (needs esbuild once: `npm i --no-save esbuild`):

```
node site-src/build.cjs
```

## Hosting

Cloudflare Workers static assets, set up in `wrangler.jsonc`: no build command, deploy command `npx wrangler deploy`. Every push to `main` goes live.

## Licence

MIT
