// Generates the installed app's icons (`npm run pwa-assets`) into public/, from
// pwa-assets/icon-source.png: the globe of the JUSTSAFE logo, square, on white.
// PROVISIONAL: derived from the project logo until the design partners supply app icons;
// replace icon-source.png (square, at least 512 px) and run this again.
//
// Output (the minimal 2023 set): favicon.ico (48), pwa-64x64.png, pwa-192x192.png,
// pwa-512x512.png, maskable-icon-512x512.png (safe-zone padding, for Android's shapes)
// and apple-touch-icon-180x180.png. The manifest and index.html name these files.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { generateAssets } from '@vite-pwa/assets-generator/api/generate-assets'
import { instructions } from '@vite-pwa/assets-generator/api/instructions'
import { minimal2023Preset } from '@vite-pwa/assets-generator/presets/minimal-2023'

const source = fileURLToPath(new URL('../pwa-assets/icon-source.png', import.meta.url))
const publicDir = fileURLToPath(new URL('../public', import.meta.url))
const white = { background: '#ffffff' }

const preset = {
  ...minimal2023Preset,
  // A little room round the globe; white, as the logo's own ground.
  transparent: { ...minimal2023Preset.transparent, padding: 0.05 },
  maskable: { ...minimal2023Preset.maskable, padding: 0.3, resizeOptions: white },
  apple: { ...minimal2023Preset.apple, padding: 0.1, resizeOptions: white },
}

const steps = await instructions({
  imageResolver: () => readFile(source),
  imageName: source,
  preset,
  faviconPreset: '2023',
  htmlLinks: { xhtml: false, includeId: false },
  basePath: '/',
  resolveSvgName: (name) => name,
})
await generateAssets(steps, true, publicDir, (message) => console.log(message))
