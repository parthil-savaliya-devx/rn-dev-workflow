# Local environment

`<FILL IN — package manager and version, Node version (.nvmrc)>`

- **One package manager only** — the one whose lockfile is committed. Yarn 2+ never runs `prepare` for the root project, so husky installs from `postinstall`; and `yarn -s` isn't a flag there.
- **Node comes from `.nvmrc`.** With a version manager, a non-interactive shell or Android Studio opened from the Dock may not find `npx`: autolinking fails with "A problem occurred starting process 'command 'npx''". Put your Node's `bin` directory on `PATH`, or start Android Studio from a shell that has it.
- **After such a failure, delete `android/build/generated/autolinking`** before rebuilding — the next build otherwise reuses the stale config and a new native package fails as `Unresolved reference`.
- **Restart Metro with `--reset-cache` after changing `babel.config.js`.** A changed `.env` value needs a native rebuild.
