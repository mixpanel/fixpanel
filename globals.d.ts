import type { Config, FlagsManager, Mixpanel } from 'mixpanel-browser';

declare global {
  /** A JSON value: flag payloads and stored properties are JSON. */
  type MixpanelJson = string | number | boolean | null | MixpanelJson[] | { [key: string]: MixpanelJson };

  /**
   * `mixpanel.flags` as the app uses it. The SDK types flag values as `any`; here they are
   * JSON values, so every caller has to check the payload shape before it uses it.
   */
  interface AppMixpanelFlags
    extends Omit<FlagsManager, 'get_variant_value' | 'get_variant_value_sync'> {
    get_variant_value(featureName: string, fallbackValue: MixpanelJson): Promise<MixpanelJson>;
    get_variant_value_sync(featureName: string, fallbackValue: MixpanelJson): MixpanelJson;
    /** SDK-internal flag store. Only the test helper setFeatureFlag() writes it. */
    _flags?: Record<string, unknown>;
  }

  /**
   * The Mixpanel instance the snippet installs on `window` (see lib/mixpanel-snippet.ts).
   * Based on the SDK's own types, with the `any` returns replaced by real types.
   */
  interface AppMixpanel
    extends Omit<Mixpanel, 'flags' | 'get_config' | 'get_distinct_id' | 'get_property' | 'identify'> {
    flags: AppMixpanelFlags;
    /** The live config object. Not in the SDK types, but the tests read it. */
    config?: Partial<Config> & { token?: string; session_recording?: unknown };
    get_config<K extends keyof Config>(prop_name: K): Config[K];
    get_distinct_id(): string;
    get_property(property_name: string): MixpanelJson | undefined;
    identify(unique_id?: string): void;
  }

  interface Window {
    /**
     * Our debug helper installed by initMixpanel()
     */
    RESET: () => void;

    /**
     * Mixpanel instance installed by the snippet on every page.
     */
    mixpanel: AppMixpanel;

    /**
     * Shared Storage API (experimental, not in lib.dom). Cleared by nukePanel().
     */
    sharedStorage?: { clear(): Promise<void> };

    /**
     * Debug helper installed by lib/analytics.ts
     */
    documentAllMethods: (obj: unknown) => void;
  }
}
