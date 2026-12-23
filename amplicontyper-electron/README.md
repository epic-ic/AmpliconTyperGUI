# AmpliconTyperGUI: amplicontyper-electron

[Electron](https://www.electronjs.org/) app for running [AmpliconTyper](https://github.com/AntonS-bio/AmpliconTyper) with a front end implemented with [Svelte](https://svelte.dev/).

This approach is largely based on [PiranhaNET](https://github.com/polio-nanopore/piranhaNET/) with the exceptions that
here we are running a PyInstaller-built local executable rather than a docker container, and that we do not need to
support a separate web application, so the Svelte app source is local to the renderer folder of the Electron app.

The directory structure under `src` follows Electron convention, with the following subdirectories:

- `main` - code which runs in the main thread, which has access to the file system and other os native functionality
- `renderer` - front end web code which forms the app's GUI
- `preload` - code which defines the interface between the main and renderer threads, and any other set up code
- `shared` - types which are shared between the main and renderer threads.

## Prerequisites

- Node 26

## Local build and run

Before running the AmpliconTyperGUI you should do a local build of the AmpliconTyper installer. See that
[README](../amplicontyper-installer/README.md) for details.

Install deps: `npm ci`
Run Electron app in dev mode: `npm run dev`

You can also do a separate Typescript build with `npm run build` but this is not necessary for a dev run.

Test data for e2e tests and for manual testing can be found in the `test_data` folder at the root of the repo. You can use the following files and folders in `test_data` for the run parameters as follows:

- Model file: `/models/typhi_v8.pkl`
- Metadata file: `metadata.tsv` or `metadata.csv`

- BAM sample type:
  - BAM location: `/bams`

- FASTQ sample type:
  - FASTQ folder: `/fastq`
  - Output BAM folder: `/target_bams`

For the output report file, you can choose any html file name, which may or may not exist yet. 

### Troubleshooting

#### Electron uninstall error

If you see the following error on `npm run dev`:

```
error during start dev server and electron app:
Error: Electron uninstall
    at getElectronPath
...
```

then run `npm run install-electron` to rebuild and re-install the electron package.

#### SUID sandbox error

Another error that may occur on set-up on Ubuntu 24.04 looks like this:

```
[<some numbers here>:FATAL:sandbox/linux/suid/client/setuid_sandbox_host.cc:166] The SUID sandbox helper binary was found, but is not configured correctly. Rather than run without sandboxing I'm aborting now. You need to make sure that /home/dmears/projects/polio-nanopore/piranhaNET/piranha-apps/node_modules/electron/dist/chrome-sandbox is owned by root and has mode 4755.
```

This can be addressed by following [this comment](https://github.com/electron/electron/issues/42510#issuecomment-2171583086)'s advice to first lift a restriction introduced by Ubuntu 24.04, and you should probably reset that setting once you have successfully started the app:

```sh
sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0
```

Afterwards:

```sh
sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=1
```

## Type check

Run a full type check with `npm run typecheck`. This is also run as part of the build script `npm run build`.

## Tests

Run e2e tests with `npm run test:e2e`. This script requires [xvfb](https://xorg.freedesktop.org/archive/X11R7.6/doc/man/man1/Xvfb.1.xhtml) to be installed, so you will need to run `sudo apt update && sudo apt install xvfb` if it is not already installed.

Run unit tests with `npm run test:unit` or with `npm run coverage` to include coverage.
