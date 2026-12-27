# NOIR — Stories in the Dark

NOIR is a responsive static preview with a dark graphite and deep-crimson Liquid Glass-inspired interface. The single-file page includes a large swipeable latest-episode carousel (newest first, with title, short description, arrows, dots and "Watch now"), a "Latest Episode" panel, series with numbered episodes, search, My List, continue-watching for the current session, and a mobile bottom navigation. Home, Discover, Anime, Manhwa, Series and My List have separate hash-routed views (`#top`, `#discover`, `#anime`, `#manhwa`, `#series`, `#my-list`): only the active view is shown, each switch returns to the top, and search opens Discover. The top bar shows only the NOIR brand and the search field at every width — there is no title/navigation row under the brand. The six page buttons (Home, Discover, Anime, Manhwa, Series, My List) sit in the bottom navigation bar and mark the active page. Scrolling stays inside the active page; switching pages always starts at the top. On mobile, tapping does not auto-zoom (locked viewport scale, 16px form fields, manipulation touch action).

## Local preview

Run `python3 -m http.server 8000` in this directory and open `http://localhost:8000`. This viewer-only preview has no visible creator interface, sign-in, public upload, or video storage. No episodes are currently published. A hidden Creator Studio demo (for the future verified-admin login only) includes local episode management with confirmed deletion of single episodes, whole series, or all videos in the current browser tab; this is a demo and does not delete anything on a server.

## Production boundary

The public site is hosted at https://timothynjeri078-stack.github.io/. This is a static demo: it does not have a secure creator-only login or public video storage. A real creator-only service requires a verified creator identity, server-side access controls, protected upload management and suitable public video hosting. Never put passwords or privileged service keys in public website files or Git.
