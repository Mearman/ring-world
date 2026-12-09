interface ImportMetaEnv {
  /** Build id for telemetry: a commit, or `dev` under the dev server (vite.config.ts). */
  readonly ARCWARD_BUILD: string;
  /** `off` when the build has no collector to send telemetry to (vite.config.ts). */
  readonly ARCWARD_TELEMETRY: 'on' | 'off';
}
