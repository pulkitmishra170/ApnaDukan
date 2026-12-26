#!/usr/bin/env bash
# Netlify build: publishes only the website's files, in site/, with the code minified.
# Minifying makes the published code compact and hard to read; the copyright line
# at the top of each file (/*! ... */) is kept. Source stays readable in this repository.
set -euo pipefail
ESBUILD=esbuild@0.28.2   # pinned: change only on purpose, then test the minified site

rm -rf site
mkdir -p site/js/vendor site/css
cp -r index.html admin.html rider.html 404.html manifest.webmanifest sw.js img site/   # sw.js stays at the top: it only controls pages in its own folder and below
cp js/vendor/*.js site/js/vendor/          # already minified; copied as-is so its SHA-256 still matches

npx --yes "$ESBUILD" js/*.js --minify --legal-comments=inline --charset=utf8 --log-level=warning --outdir=site/js
npx --yes "$ESBUILD" css/*.css --minify --target=chrome80,edge80,firefox78,safari13.1,ios13.4 --legal-comments=inline --charset=utf8 --log-level=warning --outdir=site/css

echo "Built site/: $(find site -type f | wc -l) files"
