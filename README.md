# NOIR — Stories in the Dark

NOIR is a responsive static preview with a dark graphite and deep-crimson Liquid Glass-inspired interface. The single-file page includes a large swipeable latest-episode carousel (newest first, with title, short description, arrows, dots and "Watch now"), a "Latest Episode" panel, series with numbered episodes, search, My List, continue-watching for the current session, and a mobile bottom navigation.

## Local preview

Run `python3 -m http.server 8000` in this directory and open `http://localhost:8000`. The Creator Studio section is hidden for visitors in this public preview and is meant to appear only after a real admin sign-in. In the current demo there is no sign-in, no upload and no publishing: locally selected videos stay only in the open browser tab and are cleared when the page is refreshed or closed (up to 20 files, 2 GB each).

## Production boundary

The public site is hosted at https://timothynjeri078-stack.github.io/. This is a static demo: it does not have a secure creator-only login or public video storage. A real creator-only service requires a verified creator identity, server-side access controls, protected upload management and suitable public video hosting. Never put passwords or privileged service keys in public website files or Git.
