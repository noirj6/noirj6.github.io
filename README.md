# NOIR — Stories in the Dark

NOIR is a responsive static preview with a dark, crimson Liquid Glass-inspired interface. It includes a swipeable latest-upload carousel, series and episode numbering, search, genre filters, sorting, My List, playback progress, an on-device play ranking, and a player with next-episode controls. The mood finder is a local keyword-matching concept preview, not an AI model.

## Local preview

Run `python3 -m http.server 8000` in this directory and open `http://localhost:8000`. Creator Studio adds videos only to the IndexedDB storage of that browser profile and website origin. They are not published for other visitors, and clearing site data can remove them. Playback progress, the play ranking and My List are also local to the browser.

## Production boundary

The public site is hosted at https://timothynjeri078-stack.github.io/. This is a static demo: it does not have a secure creator-only login or public video storage. Creator Studio is accessible to visitors for their own local previews. A real creator-only service requires a verified creator identity, server-side access controls, protected upload management and suitable public video hosting. Never put passwords or privileged service keys in public website files or Git.
