# Changelog

All notable changes to the fmusicmc ai extension are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.7.5] - 2026-12-31

### Fixed
- The optional SerpAPI key saved in options is now actually used: when a
  key is set, background context comes from a SerpAPI web search (top
  answer/organic snippets for the post's cashtags, hashtags and keywords),
  as the options page and README already promised. Without a key, or if
  the search fails or finds nothing, it falls back to the Wikipedia
  summary as before. Added `https://serpapi.com/*` to `host_permissions`
  for this; the key is only sent to serpapi.com.
- Added a regression test (`tests/background-search.test.mjs`, run with
  `node --test tests/background-search.test.mjs`) covering the SerpAPI path, the Wikipedia fallback
  when SerpAPI fails, and Wikipedia-only behavior without a key.

## [1.7.4] - 2026-12-30

### Security
- Restricted `web_accessible_resources` in the manifest: previously
  `lib/*.js`, `styles/*.css`, `icons/*.png` and `assets/*.png` were exposed
  to `<all_urls>`, so any website could probe for the extension and read
  those files. Only the two files the content script actually loads into
  the page (`styles/overlay.css` and `icons/icon128.png`) are now
  web-accessible, and only on `https://x.com/*` and `https://twitter.com/*`.
  `lib/llm.js` is imported by the background service worker and the logos
  are shown on extension pages, so neither needs web access.

## [1.7.3] - 2026-12-29

### Security
- API keys (`apiKey`, `serpApiKey`) are now stored in Chrome
  `storage.local` instead of `storage.sync`, so they stay on this device
  and are never synced to the Chrome account. Keys saved by older
  versions in `storage.sync` are moved to `storage.local` automatically
  on update and deleted from sync.

## [1.7.2] - 2026-12-28

### Added
- Extension source code unpacked into the `fmusicmc-ai/` folder so it can
  be reviewed and edited directly in this repository. The zip in the
  repository root remains the complete installable package (it also
  contains the icon and logo PNG files).
