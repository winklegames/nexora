# Nexora

**A modern browser experience powered by Rammerhead.**

Nexora is a browser-style web experience built on top of [Rammerhead](https://github.com/binary-person/rammerhead), featuring a custom browser shell, a polished interface, and the flexibility of Rammerhead's proxy technology.

Rather than presenting users with a traditional proxy interface, Nexora wraps the underlying technology in a more complete browser experience, designed to feel familiar, modern, and easy to use.

> Nexora is a fork of Rammerhead, with its own browser interface and customizations.

## Features

- **Custom Browser Shell** — A modern, browser-inspired interface built specifically for Nexora.
- **Rammerhead Engine** — Uses Rammerhead's proxy technology to load supported websites.
- **Session Support** — Create and manage browsing sessions.
- **Cookie & Local Storage Persistence** — Preserve session data between visits.
- **Broad Website Compatibility** — Supports a wide range of websites through the Rammerhead engine.
- **Customizable Experience** — Extend and modify the browser interface to suit your needs.

## Browser shell

`public/index.html` is a full browser UI (tabs, address bar, menu, settings, history, private sessions, dev tools) around the proxy. Every tab is a frame on the proxy's own origin; links, forms and `window.open` that ask for a new window become tabs instead of real windows. The original launcher is still available at `/classic.html`. Source: `public/nexora.js`, `public/nexora.css`.

## Powered by Rammerhead

Nexora uses [Rammerhead](https://github.com/binary-person/rammerhead), an open-source web proxy based on TestCafe Hammerhead.

Rammerhead handles the underlying website proxying, session management, and browser-side request handling, while Nexora provides its own browser shell and user experience.

Nexora would not be possible without the work of the original Rammerhead developers and contributors.

## Installation & Setup

### Requirements

- Node.js (v16 or newer; use a currently supported Node.js release where possible)
- npm

### Getting started

Clone the repository:

```bash
git clone https://github.com/winklegames/nexora.git
cd nexora
```

Install dependencies:

```bash
npm install
```

Build the project:

```bash
npm run build
```

Start the server:

```bash
node src/server.js
```

Configure the underlying Rammerhead settings in `src/config.js` or create a root-level `config.js` to override the default configuration.

## Credits & Acknowledgements

Nexora is a fork of [Rammerhead](https://github.com/binary-person/rammerhead).

Special thanks to the Rammerhead developers and contributors for creating and maintaining the proxy technology that powers this project.

- **Rammerhead:** https://github.com/binary-person/rammerhead
- **Rammerhead Demo:** https://demo-opensource.rammerhead.org
- **Rammerhead Support:** https://discord.gg/VNT4E7gN5Y

## License

Nexora is derived from Rammerhead. Please refer to the original repository's license and preserve all applicable copyright notices and attribution when distributing this fork.

---

**Nexora** — A different way to browse.
