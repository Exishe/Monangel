# Monangel

The showcase website of Monangel, a women's clothing store with two shops in Yerevan. Plain HTML, CSS and JavaScript: no server, no database, no accounts, no ordering.

## See it on your computer

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install.

```
npm start
```

Then open http://localhost:8954.

## Change what the store shows

Everything the store sells and its addresses are in `src/store.json`.

- **A piece of clothing** is one line under `products`: `picture`, `name`, `size`, `code`, `category`. Leave `size` or `code` empty (`""`) to hide it.
- **Its two pictures** go in `static/img/`: `name.webp` on a hanger and `name_f.webp` lying flat, 720 pixels wide with a transparent background.
- **`homeRails`** lists what hangs on the home page: tops on the first rail, bottoms on the second.
- **`collections`** are the outfits on the collections page, in groups: `title`, the background `tint` (`sun`, `sky`, `petal` or `leaf`) and one to three `pieces` by their picture names, bottoms last.
- **`shops`** are the addresses, hours and phones.

The words on the pages are in `build.mjs`, the look in `src/site.css`, the movement in `src/site.js`.

## Put it online

`npm run build` writes the finished site to `dist/`. Any host that serves plain files can show it.

- **Vercel** reads `vercel.json`.
- **Cloudflare**: build command `node build.mjs`, output folder `dist`; headers come from `static/_headers`.

## Before the public launch

The site currently asks search engines to stay away. To open it: set `PUBLIC_LAUNCH=yes` and `SITE_URL=https://the-address` for the build, and delete the `X-Robots-Tag` line in both `vercel.json` and `static/_headers`.

Still to do first:

- Put the store's product photos in place of the drawn clothes pictures.
- Check the addresses, hours, phones, codes and sizes with the store.
- Put the store's original logo file in place of `src/logo.svg` and `src/name.svg`.

## Made with

[GSAP](https://gsap.com) 3.15.1 (standard no-charge licence), [Lenis](https://github.com/darkroomengineering/lenis) 1.3.32 (MIT) and Montserrat arm (SIL Open Font License), all stored in this repository.

## Snow and New Year lights

The snowflake in the menu turns on snow and lights, and turns them off again. Its code is in `src/winter.js`, which visitors download only when they press it. The button shows by itself from December to February; the months are in `src/site.js` (search for `getMonth`).
