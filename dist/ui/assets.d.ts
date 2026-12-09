import { type Signal } from "./signals.js";
import { type FontRole } from "./theme.js";
export interface CustomFontOptions {
    weight?: string;
    style?: string;
    unicodeRange?: string;
    /** Optional: automatically assign this font as the active theme font for a role */
    bindRole?: FontRole;
}
/**
 * Loads a custom font (.woff2, .ttf, .otf) into `document.fonts` so both
 * Canvas2D (`ctx.text`, `ctx.onCanvasDraw`) and DOM (`ctx.input`, `ctx.mountDom`)
 * render with accurate glyph metrics immediately.
 */
export declare function loadFont(family: string, source: string | BufferSource, options?: CustomFontOptions): Promise<FontFace>;
/**
 * Dynamically loads an external UMD/IIFE JS library and resolves an optional
 * `window[globalName]` export with deduplication.
 */
export declare function loadScript<T = unknown>(url: string, globalName?: string): Promise<T>;
export type AssetKind = "image" | "bitmap" | "text" | "json" | "arrayBuffer" | "wasm";
export interface AssetKindMap {
    image: HTMLImageElement;
    bitmap: ImageBitmap;
    text: string;
    json: unknown;
    arrayBuffer: ArrayBuffer;
    wasm: WebAssembly.WebAssemblyInstantiatedSource;
}
/**
 * Fetches, decodes, and caches custom assets (textures, `.wgsl` shaders,
 * JSON configs, binary buffers, or custom `.wasm` modules).
 */
export declare function loadAsset<K extends AssetKind>(url: string, kind: K, wasmImports?: WebAssembly.Imports): Promise<AssetKindMap[K]>;
/** Reactive helper that tracks async asset/font readiness inside components */
export declare function useAsyncResource<T>(loader: () => Promise<T>): {
    data: Signal<T | null>;
    ready: Signal<boolean>;
    error: Signal<Error | null>;
};
export declare function clearAssetCache(): void;
export interface IridicPluginHost {
    onBeforeFrame: (fn: (dt: number, elapsed: number) => void) => () => void;
    onAfterFrame: (fn: (dt: number, elapsed: number) => void) => () => void;
}
export interface IridicPlugin {
    readonly name: string;
    setup: (host: IridicPluginHost) => void | (() => void);
}
export declare function definePlugin(plugin: IridicPlugin): IridicPlugin;
