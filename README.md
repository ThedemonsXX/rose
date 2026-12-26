# Rose of Words

An immersive romantic WebGL experience featuring a procedurally animated rose built from multilingual expressions of love.

## Run

From this directory:

```bash
py run.py
```

or:

```bash
python run.py
```

The generator creates `generated_site/`, creates `dist/rose-of-words.zip`, starts a local server at `http://127.0.0.1:8000`, and opens it in your browser.

Options:

```bash
python run.py --no-server
python run.py --no-open
python run.py --port 8080
```

No third-party Python packages are required. The browser loads Three.js and Google Fonts from CDNs; an internet connection is required for those resources. The experience remains usable with unavailable fonts or CDNs, though the 3D rendering requires Three.js.

## Structure

- `run.py` — Python generator, server, and ZIP packaging
- `templates/` — HTML, CSS, and JavaScript source
- `translations.json` — reusable multilingual phrase data
- `assets/` — optional copied media
- `generated_site/` — generated launchable website
- `dist/rose-of-words.zip` — distributable archive

## Interaction

- Move the pointer or touch the screen to gently move the camera and rose.
- Select **Make it bloom again** to replay the cinematic bloom.
- The note button enables optional ambient sound; sound is off by default.
- Reduced-motion operating system settings reduce transitions.

## Free hosting with GitHub Pages

1. Create a public GitHub repository.
2. Push this project to the repository's `main` branch.
3. In GitHub, open **Settings > Pages**.
4. Under **Build and deployment**, select **Source: GitHub Actions**.
5. Open the **Actions** tab and allow the `Deploy Rose of Words to GitHub Pages` workflow to run.
6. GitHub will publish the generated `generated_site/` directory at your free `*.github.io` URL.

The workflow is in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml). Every push to `main` automatically rebuilds and deploys the website.
