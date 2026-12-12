// aero: user style loader.
// Reads <app data dir>/aero/aero.css and applies it on top of the app styles, then
// re-checks the file every 1.5 s so edits show up without restarting the app.
// Inside that CSS, aero://picture.png refers to a file in the same aero folder.
import { convertFileSrc } from '@tauri-apps/api/core'
import { appDataDir, join } from '@tauri-apps/api/path'
import { readTextFile } from '@tauri-apps/plugin-fs'

const STYLE_ID = 'aero-user-style'
const POLL_MS = 1500

let lastCss: string | null = null

function resolveAeroUrls(css: string, dir: string): string {
	const sep = dir.includes('\\') ? '\\' : '/'
	return css.replace(/aero:\/\/([^"')\s]+)/g, (_match: string, name: string) =>
		convertFileSrc(dir + sep + name.replace(/[\\/]+/g, sep)),
	)
}

async function applyAeroCss(dir: string): Promise<void> {
	let css = ''
	try {
		css = await readTextFile(await join(dir, 'aero.css'))
	} catch {
		css = ''
	}

	let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null
	if (!el) {
		el = document.createElement('style')
		el.id = STYLE_ID
	}
	if (css !== lastCss) {
		lastCss = css
		el.textContent = resolveAeroUrls(css, dir)
	}
	// keep the element last in <head> so it wins over styles the app adds later
	if (document.head.lastElementChild !== el) {
		document.head.appendChild(el)
	}
}

export async function initAero(): Promise<void> {
	try {
		const dir = await join(await appDataDir(), 'aero')
		await applyAeroCss(dir)
		window.setInterval(() => {
			void applyAeroCss(dir)
		}, POLL_MS)
	} catch (error) {
		console.warn('[aero] user styles are unavailable', error)
	}
}
