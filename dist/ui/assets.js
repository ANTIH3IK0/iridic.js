import { signal } from "./signals.js";
import { IridicTheme } from "./theme.js";
const loadedFonts = new Map();
/**
 * Loads a custom font (.woff2, .ttf, .otf) into `document.fonts` so both
 * Canvas2D (`ctx.text`, `ctx.onCanvasDraw`) and DOM (`ctx.input`, `ctx.mountDom`)
 * render with accurate glyph metrics immediately.
 */
export async function loadFont(family, source, options = {}) {
    const weight = options.weight ?? "400";
    const style = options.style ?? "normal";
    const cacheKey = `${family}::${weight}::${style}`;
    let pending = loadedFonts.get(cacheKey);
    if (!pending) {
        pending = (async () => {
            const src = typeof source === "string"
                ? source.startsWith("url(")
                    ? source
                    : `url(${JSON.stringify(source)})`
                : source;
            const face = new FontFace(family, src, {
                weight,
                style,
                unicodeRange: options.unicodeRange,
            });
            const loaded = await face.load();
            document.fonts.add(loaded);
            await document.fonts.ready;
            return loaded;
        })();
        loadedFonts.set(cacheKey, pending);
    }
    const face = await pending;
    if (options.bindRole) {
        IridicTheme.setFont(options.bindRole, family);
    }
    return face;
}
/* ============================================================================
 * 2. CUSTOM JS / CDN SCRIPT LOADER
 * ========================================================================== */
const loadedScripts = new Map();
/**
 * Dynamically loads an external UMD/IIFE JS library and resolves an optional
 * `window[globalName]` export with deduplication.
 */
export function loadScript(url, globalName) {
    const existing = loadedScripts.get(url);
    if (existing)
        return existing;
    const task = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = url;
        script.async = true;
        script.onload = () => {
            const exported = globalName
                ? window[globalName]
                : undefined;
            resolve(exported);
        };
        script.onerror = () => {
            loadedScripts.delete(url);
            reject(new Error(`[Iridic] Failed to load external script: ${url}`));
        };
        document.head.appendChild(script);
    });
    loadedScripts.set(url, task);
    return task;
}
const assetCache = new Map();
/**
 * Fetches, decodes, and caches custom assets (textures, `.wgsl` shaders,
 * JSON configs, binary buffers, or custom `.wasm` modules).
 */
export function loadAsset(url, kind, wasmImports) {
    const key = `${kind}::${url}`;
    const cached = assetCache.get(key);
    if (cached)
        return cached;
    const task = (async () => {
        if (kind === "image") {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => resolve(img);
                img.onerror = () => reject(new Error(`[Iridic] Failed to load image: ${url}`));
                img.src = url;
            });
        }
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`[Iridic] HTTP ${res.status} loading asset: ${url}`);
        }
        if (kind === "bitmap") {
            const blob = await res.blob();
            return createImageBitmap(blob);
        }
        if (kind === "text")
            return res.text();
        if (kind === "json")
            return res.json();
        if (kind === "arrayBuffer")
            return res.arrayBuffer();
        if (kind === "wasm") {
            if (typeof WebAssembly.instantiateStreaming === "function") {
                try {
                    return await WebAssembly.instantiateStreaming(res.clone(), wasmImports);
                }
                catch {
                    // Fallback if server MIME type is not application/wasm
                }
            }
            const bytes = await res.arrayBuffer();
            return WebAssembly.instantiate(bytes, wasmImports);
        }
        throw new Error(`[Iridic] Unsupported asset kind: ${String(kind)}`);
    })();
    assetCache.set(key, task);
    return task;
}
/** Reactive helper that tracks async asset/font readiness inside components */
export function useAsyncResource(loader) {
    const data = signal(null);
    const ready = signal(false);
    const error = signal(null);
    loader()
        .then((res) => {
        data.set(res);
        ready.set(true);
    })
        .catch((err) => {
        error.set(err instanceof Error ? err : new Error(String(err)));
    });
    return { data, ready, error };
}
export function clearAssetCache() {
    assetCache.clear();
    loadedScripts.clear();
}
export function definePlugin(plugin) {
    return plugin;
}
