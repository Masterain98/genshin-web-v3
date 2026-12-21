/*
 * Minimal ambient declarations for Quasar build-mode optional peer types.
 *
 * This is a SPA-only project. Quasar's configuration types reference
 * Electron / PWA / BEX packages unconditionally, but these build modes are
 * not used here. Declaring the few types Quasar imports keeps type-checking
 * honest (no global skipLibCheck) without installing heavy build packages.
 */

declare namespace chrome {
  namespace runtime {
    interface Port {
      name?: string
      onMessage: unknown
      onDisconnect: unknown
      postMessage: (message: unknown) => void
      disconnect: () => void
    }
  }
}

declare module 'electron-builder' {
  export interface Configuration {
    [key: string]: unknown
  }
}

declare module 'builder-util' {
  export type Arch = string
}

declare module '@electron/packager' {
  export type Options = Record<string, unknown>
  export type OfficialArch = string
  export type OfficialPlatform = string
}

declare module 'workbox-build' {
  export type GenerateSWOptions = Record<string, unknown>
  export type InjectManifestOptions = Record<string, unknown>
}
