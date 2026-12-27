# NOIR — Stories in the Dark

NOIR is a responsive static preview with a dark graphite and deep-crimson Liquid Glass-inspired interface. The single-file page includes a large swipeable latest-episode carousel (newest first, with title, short description, arrows, dots and "Watch now"), a "Latest Episode" panel, series with numbered episodes, search, My List, continue-watching for the current session, and a mobile bottom navigation.

## Local preview

Run `python3 -m http.server 8000` in this directory and open `http://localhost:8000`. This viewer-only preview has no creator interface, sign-in, file selection, public upload, or video storage. No episodes are currently published.

## Production boundary

The public site is hosted at https://timothynjeri078-stack.github.io/. This is a static demo: it does not have a secure creator-only login or public video storage. A real creator-only service requires a verified creator identity, server-side access controls, protected upload management and suitable public video hosting. Never put passwords or privileged service keys in public website files or Git.
