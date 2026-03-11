# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Application
This a peer to peer task board application. Built as a local-first
progressive web app.

A reference application is in `lista/` this is a similar p2p application that
should be used as inspiration. The sync, peer to peer, offline, storage and
storage backend should be very similar to that project.
The testing setup should be really similar. Always take inspiraion from that
project.

The application is a task board. It has a ui for the board, a task detail ui
and a settings menu where you can share the list, change the column
definitions.

The ui shows columns for each of the defined columns. In each columns all tasks
with that "state" are shown.

You should be able to drag and drop cards to sort them and move to different
columns.

A task can have a list of subtask which are displayed as a list checkboxes in
the task details and task card.


the url pattern should be `<baseurl>/<boardID>`
and `<baseurl>/<boardID>/task/<taskID>` for the task details.


# Tech notes
Write simple and clean components. Use CSS instead of extra divs.
Use separate presentational and logic components.

Use tailwind and leverage the tailwind variables as much as possible.


Don't ever change in `lista/`


## Development Commands

```bash
bun run dev      # Start dev server on port 3000
bun run build    # Production build to dist/
bun run serve    # Preview production build
```

Run the tests with: `bun run test`

Package manager: bun

## Tech Stack

- **Solid.js** - Reactive UI framework (not React)
- **tanstack router** - Client-side routing with data loaders
- **Vite** - Build tool and dev server
- **Tailwind CSS v4** - Utility-first styling via PostCSS
- **TypeScript** - Strict mode enabled
- **Y.js** - For state management and sync
    Using the WebRTC communication protocol, using a public signaling server.
    And LocalStorage for persistent.

