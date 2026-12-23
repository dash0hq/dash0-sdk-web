import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InitOptions, InstrumentationName } from "../types/options";
import { PropagatorConfig, Vars } from "../vars";
import {
  DEPLOYMENT_ENVIRONMENT_NAME,
  DEPLOYMENT_ID,
  DEPLOYMENT_NAME,
  SERVICE_NAME,
  SERVICE_NAMESPACE,
  VCS_CHANGE_ID,
  VCS_OWNER_NAME,
  VCS_PROVIDER_NAME,
  VCS_REF_HEAD_NAME,
  VCS_REF_HEAD_REVISION,
  VCS_REPOSITORY_NAME,
  VCS_REPOSITORY_URL_FULL,
} from "../semantic-conventions";
import { init as initFun } from "./init";
import { page, SDK } from "./page";
import { localStorage, sessionStorage, win } from "../utils/globals";

// Mock all the instrumentation modules
vi.mock("../instrumentations/web-vitals", () => ({
  startWebVitalsInstrumentation: vi.fn(),
}));

vi.mock("../instrumentations/errors", () => ({
  startErrorInstrumentation: vi.fn(),
}));

vi.mock("../instrumentations/http/fetch", () => ({
  instrumentFetch: vi.fn(),
}));

vi.mock("../instrumentations/http/xhr", () => ({
  instrumentXhr: vi.fn(),
}));

vi.mock("../instrumentations/navigation", () => ({
  startNavigationInstrumentation: vi.fn(),
}));

vi.mock("../instrumentations/session-recording", () => ({
  armSessionRecording: vi.fn(),
}));

vi.mock("../instrumentations/frustration/rage-click", () => ({
  startRageClickInstrumentation: vi.fn(),
}));

vi.mock("../instrumentations/resources", () => ({
  startResourceTimingInstrumentation: vi.fn(),
}));

vi.mock("../instrumentations/profiling", () => ({
  startProfiling: vi.fn(),
}));

vi.mock("../instrumentations/console", () => ({
  startConsoleInstrumentation: vi.fn(),
}));

// Mock the utils module to control loc.hostname
vi.mock("../utils", async () => {
  const actual = await vi.importActual("../utils");
  return {
    ...actual,
    loc: { hostname: "test-hostname.example.com" },
    isSessionSampledIn: vi.fn((actual as typeof import("../utils")).isSessionSampledIn),
  };
});

import { startErrorInstrumentation } from "../instrumentations/errors";
import { instrumentFetch } from "../instrumentations/http/fetch";
import { instrumentXhr } from "../instrumentations/http/xhr";
import { startNavigationInstrumentation } from "../instrumentations/navigation";
import { startWebVitalsInstrumentation } from "../instrumentations/web-vitals";
import { armSessionRecording } from "../instrumentations/session-recording";
import { startRageClickInstrumentation } from "../instrumentations/frustration/rage-click";
import { startResourceTimingInstrumentation } from "../instrumentations/resources";
import { startProfiling } from "../instrumentations/profiling";
import { startConsoleInstrumentation } from "../instrumentations/console";

describe("init", () => {
  const baseOptions: InitOptions = {
    serviceName: "test-service",
    endpoint: { url: "https://test-endpoint.com", authToken: "dash0_pk_AbC1234xyz789" },
  };
  let vars: Vars;
  let init: typeof initFun;

  beforeEach(async () => {
    vi.clearAllMocks();
    delete page?.[SDK];
    vi.resetModules();
    // Reset vars state after module reset
    // since init itself needs vars, this needs to imported again as well.
    // Otherwise the tests that make assumptions on the vars fail because they use a different reference.
    const { vars: importedVars } = await import("../vars");
    const { init: importedInit } = await import("./init");
    vars = importedVars;
    init = importedInit;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("keeps the first copy's settings and sampling decision when a second bundle initializes", async () => {
    vi.resetModules();
    const second = await import("../entrypoint/npm-package");
    init({ ...baseOptions, sessionSamplingRate: 0 });
    second.init({
      ...baseOptions,
      additionalSignalAttributes: { second: true },
      ignoreUrls: ["/private"],
      propagators: [{ type: "traceparent", match: ["https://other.example"] }],
    });

    expect(startNavigationInstrumentation).not.toHaveBeenCalled();
    const secondVars = (await import("../vars")).vars;
    expect(secondVars.endpoints).toEqual([]);
    expect(secondVars.ignoreUrls).toEqual([]);
    expect(secondVars.propagators).toBeUndefined();
    expect(secondVars.signalAttributes.some(({ key }) => key === "second")).toBe(false);

    second.addSignalAttribute("forwarded", "yes");
    expect(vars.signalAttributes).toContainEqual({ key: "forwarded", value: { stringValue: "yes" } });
  });

  it("claims the page before instrumentations can call into another copy", async () => {
    vi.resetModules();
    const second = await import("../entrypoint/npm-package");
    vi.mocked(startNavigationInstrumentation).mockImplementationOnce(() => second.init(baseOptions));
    init(baseOptions);

    expect(startNavigationInstrumentation).toHaveBeenCalledTimes(1);
  });

  it("allows another copy to initialize if instrumentation throws during startup", async () => {
    vi.mocked(startNavigationInstrumentation).mockImplementationOnce(() => {
      throw new Error("navigation unavailable");
    });
    expect(() => init(baseOptions)).toThrow("navigation unavailable");

    vi.resetModules();
    const second = await import("../entrypoint/npm-package");
    second.init(baseOptions);
    expect(startNavigationInstrumentation).toHaveBeenCalledTimes(2);
    expect((await import("../vars")).vars.endpoints).toEqual([baseOptions.endpoint]);
  });

  describe("auth token kind", () => {
    it("starts with a public token without logging", () => {
      const spyOnWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

      init(baseOptions);

      expect(vars.endpoints).toEqual([baseOptions.endpoint]);
      expect(startNavigationInstrumentation).toHaveBeenCalled();
      expect(spyOnWarn).not.toHaveBeenCalled();
      spyOnWarn.mockRestore();
    });

    it("trims whitespace around a public token and sends the trimmed token", () => {
      init({ ...baseOptions, endpoint: { url: "https://test-endpoint.com", authToken: " dash0_pk_AbC1234xyz789\n" } });

      expect(vars.endpoints).toEqual([{ url: "https://test-endpoint.com", authToken: "dash0_pk_AbC1234xyz789" }]);
      expect(startNavigationInstrumentation).toHaveBeenCalled();
    });

    it("refuses to start with a secret token and logs why", () => {
      const spyOnError = vi.spyOn(console, "error").mockImplementation(() => {});

      init({ ...baseOptions, endpoint: { url: "https://test-endpoint.com", authToken: "dash0_sk_AbC1234xyz789" } });

      expect(startNavigationInstrumentation).not.toHaveBeenCalled();
      expect(instrumentFetch).not.toHaveBeenCalled();
      expect(vars.endpoints).toEqual([]);
      expect(spyOnError).toHaveBeenCalledWith(expect.stringContaining("secret token"));
      spyOnError.mockRestore();
    });

    it.each([
      ["a legacy auth token", "auth_abcdefghijklmnopqrstuvwxyz123456"],
      ["any other string", "my-token"],
      ["an empty string", ""],
      ["a public token prefix without a body", "dash0_pk_"],
      ["a public token with whitespace inside", "dash0_pk_AbC 1234xyz789"],
      ["a public token with characters outside base62", "dash0_pk_AbC-1234"],
    ])("starts with %s and warns that 1.0 will refuse it", (_name, authToken) => {
      const spyOnWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const endpoint = { url: "https://test-endpoint.com", authToken };

      init({ ...baseOptions, endpoint });

      expect(startNavigationInstrumentation).toHaveBeenCalled();
      expect(vars.endpoints).toEqual([endpoint]);
      expect(spyOnWarn).toHaveBeenCalledWith(expect.stringContaining("Version 1.0"));
      spyOnWarn.mockRestore();
    });

    it("refuses to start when any one of several endpoints has a secret token", () => {
      const spyOnError = vi.spyOn(console, "error").mockImplementation(() => {});

      init({
        ...baseOptions,
        endpoint: [
          { url: "https://a.example.com", authToken: "dash0_pk_AbC1234xyz789" },
          { url: "https://b.example.com", authToken: "dash0_sk_AbC1234xyz789" },
        ],
      });

      expect(startNavigationInstrumentation).not.toHaveBeenCalled();
      expect(vars.endpoints).toEqual([]);
      expect(spyOnError).toHaveBeenCalledWith(expect.stringContaining("endpoint #2"));
      spyOnError.mockRestore();
    });

    it("warns once for each endpoint without a public token", () => {
      const spyOnWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

      init({
        ...baseOptions,
        endpoint: [
          { url: "https://a.example.com", authToken: "auth_legacy1" },
          { url: "https://b.example.com", authToken: "dash0_pk_AbC1234xyz789" },
          { url: "https://c.example.com", authToken: "auth_legacy2" },
        ],
      });

      const warnings = spyOnWarn.mock.calls.map((call) => String(call.join(" ")));
      expect(warnings.filter((w) => w.includes("Version 1.0"))).toHaveLength(2);
      expect(warnings.some((w) => w.includes("endpoint #1"))).toBe(true);
      expect(warnings.some((w) => w.includes("endpoint #3"))).toBe(true);
      expect(startNavigationInstrumentation).toHaveBeenCalled();
      spyOnWarn.mockRestore();
    });

    it.each([
      ["a secret token", "dash0_sk_SuperSecret123"],
      ["a legacy auth token", "auth_SuperSecret123"],
    ])("never logs %s", (_name, authToken) => {
      const spyOnError = vi.spyOn(console, "error").mockImplementation(() => {});
      const spyOnWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

      init({
        ...baseOptions,
        endpoint: { url: `https://test-endpoint.com/?token=${authToken}`, authToken },
      });

      const logged = JSON.stringify([spyOnError.mock.calls, spyOnWarn.mock.calls]);
      expect(logged).toContain("endpoint #1");
      expect(logged).not.toContain("SuperSecret123");
      spyOnError.mockRestore();
      spyOnWarn.mockRestore();
    });

    it("can start after a refused init once the token is fixed", () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      init({ ...baseOptions, endpoint: { url: "https://test-endpoint.com", authToken: "dash0_sk_AbC1234xyz789" } });

      init(baseOptions);

      expect(startNavigationInstrumentation).toHaveBeenCalledTimes(1);
      expect(vars.endpoints).toEqual([baseOptions.endpoint]);
      vi.mocked(console.error).mockRestore();
    });
  });

  describe("nested option merging", () => {
    it("keeps nested defaults when an override is explicitly undefined", () => {
      init({
        ...baseOptions,
        sessionRecording: { maskAllInputs: undefined, chunkMaxMillis: 1000 },
      });

      expect(vars.sessionRecording.maskAllInputs).toBe(true);
      expect(vars.sessionRecording.blockClass).toBe("dash0-block");
      expect(vars.sessionRecording.chunkMaxMillis).toBe(1000);
    });

    it("replaces the default console levels and keeps the other console defaults", () => {
      init({
        ...baseOptions,
        consoleLogs: { levels: ["log", "error"] },
      });

      expect(vars.consoleLogs.levels).toEqual(["log", "error"]);
      expect(vars.consoleLogs.maxMessageLength).toBe(4096);
    });

    it("still lets an explicit false override a nested default", () => {
      init({
        ...baseOptions,
        sessionRecording: { maskAllInputs: false },
        pageViewInstrumentation: { trackVirtualPageViews: false },
      });

      expect(vars.sessionRecording.maskAllInputs).toBe(false);
      expect(vars.pageViewInstrumentation.trackVirtualPageViews).toBe(false);
      expect(vars.pageViewInstrumentation.includeParts).toEqual([]);
    });
  });

  describe("instrumentation enablement", () => {
    it("should enable all instrumentations when enabledInstrumentations is undefined", async () => {
      init({
        ...baseOptions,
        enabledInstrumentations: undefined,
      });

      expect(startNavigationInstrumentation).toHaveBeenCalled();
      expect(startWebVitalsInstrumentation).toHaveBeenCalled();
      expect(startErrorInstrumentation).toHaveBeenCalled();
      expect(instrumentFetch).toHaveBeenCalled();
      expect(instrumentXhr).toHaveBeenCalled();
      expect(startConsoleInstrumentation).toHaveBeenCalled();
    });

    it("should not enable profiling when enabledInstrumentations is undefined", async () => {
      init({
        ...baseOptions,
        enabledInstrumentations: undefined,
      });

      expect(startProfiling).not.toHaveBeenCalled();
    });

    it("should not enable resource timing when enabledInstrumentations is undefined", async () => {
      // Opt-in by design: one span per static asset would otherwise multiply span volume for every
      // existing customer on upgrade.
      init({
        ...baseOptions,
        enabledInstrumentations: undefined,
      });

      expect(startResourceTimingInstrumentation).not.toHaveBeenCalled();
    });

    const instrumentations: InstrumentationName[] = [
      "@dash0/navigation",
      "@dash0/web-vitals",
      "@dash0/error",
      "@dash0/fetch",
      "@dash0/xhr",
      "@dash0/session-recording",
      "@dash0/frustration-signals",
      "@dash0/resource-timing",
      "@dash0/profiling",
      "@dash0/console",
    ];
    const instrumentationMocks: Record<InstrumentationName, () => void> = {
      "@dash0/navigation": startNavigationInstrumentation,
      "@dash0/web-vitals": startWebVitalsInstrumentation,
      "@dash0/error": startErrorInstrumentation,
      "@dash0/fetch": instrumentFetch,
      "@dash0/xhr": instrumentXhr,
      "@dash0/session-recording": armSessionRecording,
      "@dash0/frustration-signals": startRageClickInstrumentation,
      "@dash0/resource-timing": startResourceTimingInstrumentation,
      "@dash0/profiling": startProfiling,
      "@dash0/console": startConsoleInstrumentation,
    };

    instrumentations.forEach((instrumentation) => {
      it(`should enable ${instrumentation} instrumentation when present in enabledInstrumentations array`, async () => {
        init({
          ...baseOptions,
          enabledInstrumentations: [instrumentation],
        });

        expect(instrumentationMocks[instrumentation]).toHaveBeenCalled();

        // Check that other instrumentations are not called
        Object.entries(instrumentationMocks).forEach(([name, mock]) => {
          if (name !== instrumentation) {
            expect(mock).not.toHaveBeenCalled();
          }
        });
      });

      it(`should not enable ${instrumentation} instrumentation when not present in enabledInstrumentations array`, async () => {
        const otherInstrumentations = instrumentations.filter((i) => i !== instrumentation);

        init({
          ...baseOptions,
          enabledInstrumentations: otherInstrumentations,
        });

        expect(instrumentationMocks[instrumentation]).not.toHaveBeenCalled();

        // Check that other instrumentations are called
        otherInstrumentations.forEach((name) => {
          expect(instrumentationMocks[name]).toHaveBeenCalled();
        });
      });
    });
  });

  describe("match patterns", () => {
    it("trims strings and drops empty ones in ignoreUrls and ignoreErrorMessages", async () => {
      init({
        ...baseOptions,
        ignoreUrls: [" /callback ", "", /\/admin\//],
        ignoreErrorMessages: ["  ", "ResizeObserver loop "],
      });

      expect(vars.ignoreUrls).toEqual(["/callback", /\/admin\//]);
      expect(vars.ignoreErrorMessages).toEqual(["ResizeObserver loop"]);
    });

    it("trims strings and drops empty ones in propagator match lists", async () => {
      init({
        ...baseOptions,
        propagators: [{ type: "xray", match: [" https://api.example.com/ ", "", /\.amazonaws\.com/] }],
      });

      expect(vars.propagators).toEqual([{ type: "xray", match: ["https://api.example.com/", /\.amazonaws\.com/] }]);
    });

    it("trims strings and drops empty ones in legacy propagateTraceHeadersCorsURLs", async () => {
      init({
        ...baseOptions,
        propagateTraceHeadersCorsURLs: ["https://api.example.com/ ", " "],
      });

      expect(vars.propagators).toEqual([{ type: "traceparent", match: ["https://api.example.com/"] }]);
    });

    it("uses a single string as a one-item array, so it does not match every url", async () => {
      init({
        ...baseOptions,
        ignoreUrls: "/health" as unknown as string[],
        ignoreErrorMessages: "ResizeObserver loop" as unknown as string[],
        propagators: [{ type: "traceparent", match: "https://api.example.com/" as unknown as string[] }],
      });

      expect(vars.ignoreUrls).toEqual(["/health"]);
      expect(vars.ignoreErrorMessages).toEqual(["ResizeObserver loop"]);
      expect(vars.propagators).toEqual([{ type: "traceparent", match: ["https://api.example.com/"] }]);
    });

    it("does not break init on propagators that are not an array", async () => {
      const propagators = {} as unknown as PropagatorConfig[];
      init({ ...baseOptions, propagators });

      expect(vars.propagators).toBe(propagators);
    });

    it("removes a leading .* from regular expressions and keeps strings", async () => {
      init({
        ...baseOptions,
        ignoreUrls: [/.*\/ingest\/.*/i, "/health"],
        ignoreErrorMessages: [/.*ResizeObserver/],
      });

      expect(vars.ignoreUrls).toEqual([/\/ingest\/.*/i, "/health"]);
      expect(vars.ignoreErrorMessages).toEqual([/ResizeObserver/]);
    });
  });

  describe("propagator configuration", () => {
    it("should set propagators configuration when provided", async () => {
      const propagators: PropagatorConfig[] = [
        { type: "traceparent" as const, match: [/\/api\//] },
        { type: "xray" as const, match: [/\.amazonaws\.com/] },
      ];

      init({
        ...baseOptions,
        propagators,
      });

      expect(vars.propagators).toEqual(propagators);
    });

    it("should warn when both propagators and legacy config are provided", async () => {
      const spyOnWarn = vi.spyOn(console, "warn");
      const propagators: PropagatorConfig[] = [{ type: "traceparent" as const, match: [/\/api\//] }];

      init({
        ...baseOptions,
        propagators,
        propagateTraceHeadersCorsURLs: [/\.example\.com/],
      });

      expect(spyOnWarn).toHaveBeenCalledWith(
        "Both 'propagators' and deprecated 'propagateTraceHeadersCorsURLs' were provided. Using 'propagators' configuration. Please migrate to the new 'propagators' config."
      );
      expect(vars.propagators).toEqual(propagators);
    });

    it("should convert legacy config to new format with deprecation warning", async () => {
      const spyOnWarn = vi.spyOn(console, "warn");
      const legacyConfig = [/\.example\.com/, /\.test\.com/];

      init({
        ...baseOptions,
        propagateTraceHeadersCorsURLs: legacyConfig,
      });

      expect(spyOnWarn).toHaveBeenCalledWith(
        "'propagateTraceHeadersCorsURLs' is deprecated. Please use the new 'propagators' configuration."
      );

      expect(vars.propagators).toEqual([
        {
          type: "traceparent",
          match: [...legacyConfig],
        },
      ]);
    });

    it("should set default propagators when no configuration is provided", async () => {
      init(baseOptions);

      expect(vars.propagators).toEqual([
        {
          type: "traceparent",
          match: [],
        },
      ]);
    });

    it("should not convert empty legacy config", async () => {
      const spyOnWarn = vi.spyOn(console, "warn");

      init({
        ...baseOptions,
        propagateTraceHeadersCorsURLs: [],
      });

      expect(spyOnWarn).not.toHaveBeenCalled();
      expect(vars.propagators).toEqual([
        {
          type: "traceparent",
          match: [],
        },
      ]);
    });

    it("should handle mixed pattern types in propagators", async () => {
      const spyOnWarn = vi.spyOn(console, "warn");

      const propagators: PropagatorConfig[] = [
        {
          type: "traceparent" as const,
          match: [/\/api\//],
        },
        {
          type: "xray" as const,
          match: [/\.amazonaws\.com/, /\.aws\.com/],
        },
      ];

      init({
        ...baseOptions,
        propagators,
      });

      expect(vars.propagators).toEqual(propagators);
      expect(spyOnWarn).not.toHaveBeenCalled();
    });

    it("removes a leading .* from match patterns", async () => {
      init({
        ...baseOptions,
        propagators: [{ type: "xray", match: [/.*\.amazonaws\.com.*/i] }],
      });

      expect(vars.propagators).toEqual([{ type: "xray", match: [/\.amazonaws\.com.*/i] }]);
    });

    it("removes a leading .* from legacy propagateTraceHeadersCorsURLs", async () => {
      init({
        ...baseOptions,
        propagateTraceHeadersCorsURLs: [/.*\.example\.com.*/],
      });

      expect(vars.propagators).toEqual([{ type: "traceparent", match: [/\.example\.com.*/] }]);
    });

    it("should handle empty propagators array", async () => {
      const spyOnWarn = vi.spyOn(console, "warn");

      init({
        ...baseOptions,
        propagators: [],
      });

      expect(vars.propagators).toEqual([]);
      expect(spyOnWarn).not.toHaveBeenCalled();
    });
  });

  describe("serviceNamespace", () => {
    it("should add serviceNamespace to resource attributes when provided", async () => {
      init({
        ...baseOptions,
        serviceNamespace: "my-namespace",
      });

      const namespaceAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAMESPACE);
      expect(namespaceAttr?.value.stringValue).toBe("my-namespace");
    });

    it("should not add serviceNamespace to resource attributes when not provided", async () => {
      init(baseOptions);

      const namespaceAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAMESPACE);
      expect(namespaceAttr).toBeUndefined();
    });
  });

  describe("storageNamespace", () => {
    beforeEach(() => {
      localStorage!.clear();
      sessionStorage!.clear();
    });

    afterEach(() => {
      localStorage!.clear();
      sessionStorage!.clear();
    });

    async function initFresh(options: InitOptions): Promise<string | null> {
      delete page?.[SDK];
      vi.resetModules();
      const { init: freshInit } = await import("./init");
      freshInit(options);
      return (await import("./session")).sessionId;
    }

    it("stores the session and tab under unprefixed keys by default", () => {
      init(baseOptions);

      expect(localStorage!.getItem("d0_session")).not.toBeNull();
      expect(sessionStorage!.getItem("d0_tab")).not.toBeNull();
    });

    it("prefixes the session and tab keys with the namespace", () => {
      init({ ...baseOptions, storageNamespace: "docs" });

      expect(localStorage!.getItem("docs:d0_session")).not.toBeNull();
      expect(sessionStorage!.getItem("docs:d0_tab")).not.toBeNull();
      expect(localStorage!.getItem("d0_session")).toBeNull();
      expect(sessionStorage!.getItem("d0_tab")).toBeNull();
    });

    it("ignores a whitespace-only namespace", () => {
      init({ ...baseOptions, storageNamespace: "  " });

      expect(vars.storageNamespace).toBe("");
      expect(localStorage!.getItem("d0_session")).not.toBeNull();
    });

    it("trims the namespace", () => {
      init({ ...baseOptions, storageNamespace: " docs " });

      expect(localStorage!.getItem("docs:d0_session")).not.toBeNull();
    });

    it("gives apps on one origin separate sessions when their namespaces differ", async () => {
      const docsSession = await initFresh({ ...baseOptions, serviceName: "docs", storageNamespace: "docs" });
      const shopSession = await initFresh({ ...baseOptions, serviceName: "shop", storageNamespace: "shop" });
      const docsSessionAgain = await initFresh({ ...baseOptions, serviceName: "docs", storageNamespace: "docs" });

      expect(docsSession).not.toBeNull();
      expect(shopSession).not.toBe(docsSession);
      expect(docsSessionAgain).toBe(docsSession);
    });

    it("shares a session between apps without a namespace", async () => {
      const first = await initFresh({ ...baseOptions, serviceName: "docs" });
      const second = await initFresh({ ...baseOptions, serviceName: "shop" });

      expect(second).toBe(first);
    });
  });

  describe("sessionSamplingRate", () => {
    beforeEach(() => {
      localStorage!.clear();
    });

    afterEach(async () => {
      const actual = await vi.importActual<typeof import("../utils")>("../utils");
      vi.mocked((await import("../utils")).isSessionSampledIn).mockImplementation(actual.isSessionSampledIn);
      vi.mocked((await import("../instrumentations/session-recording")).armSessionRecording).mockReset();
      localStorage!.clear();
    });

    it("decides again for a new session before instrumentations that subscribed during init react to it", async () => {
      const { isSessionSampledIn } = await import("../utils");
      const { armSessionRecording: arm } = await import("../instrumentations/session-recording");
      const session = await import("./session");
      let firstSessionId: string | undefined;
      vi.mocked(isSessionSampledIn).mockImplementation((id) => {
        firstSessionId ??= id;
        return id === firstSessionId;
      });
      const sampledWhenNotified: boolean[] = [];
      vi.mocked(arm).mockImplementation(() =>
        session.onSessionChange(() => sampledWhenNotified.push(vars.isSessionSampled))
      );

      init({ ...baseOptions, sessionSamplingRate: 50, enabledInstrumentations: ["@dash0/session-recording"] });
      expect(vars.isSessionSampled).toBe(true);
      expect(arm).toHaveBeenCalledTimes(1);

      session.terminateSession();
      win!.dispatchEvent(new Event("pointerdown"));

      expect(session.sessionId).not.toBe(firstSessionId);
      expect(sampledWhenNotified).toEqual([false]);
    });
  });

  describe("serviceName fallback", () => {
    it("should use provided serviceName when it is valid", async () => {
      init({
        ...baseOptions,
        serviceName: "my-service",
      });

      const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
      expect(serviceNameAttr?.value.stringValue).toBe("my-service");
    });

    it("should fallback to location.hostname when serviceName is empty string", async () => {
      init({
        ...baseOptions,
        serviceName: "",
      });

      const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
      expect(serviceNameAttr?.value.stringValue).toBe("test-hostname.example.com");
    });

    it("should fallback to location.hostname when serviceName is only whitespace", async () => {
      init({
        ...baseOptions,
        serviceName: "   ",
      });

      const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
      expect(serviceNameAttr?.value.stringValue).toBe("test-hostname.example.com");
    });

    it("should fallback to location.hostname when serviceName is tabs and spaces", async () => {
      init({
        ...baseOptions,
        serviceName: " \t  \n ",
      });

      const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
      expect(serviceNameAttr?.value.stringValue).toBe("test-hostname.example.com");
    });

    it.each([
      ["single quote", "evil';DROP TABLE users;--"],
      ["double quote", 'svc"name'],
      ["semicolon", "svc;injected"],
      ["open brace", "svc${tpl}"],
      ["close brace", "svc}name"],
      ["less-than", "<script>"],
      ["greater-than", "svc>name"],
      ["embedded newline", "svc\nname"],
      ["NUL byte", "svc\x00name"],
    ])("should fallback to location.hostname by default when serviceName contains %s", async (_label, suspicious) => {
      init({
        ...baseOptions,
        serviceName: suspicious,
      });

      const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
      expect(serviceNameAttr?.value.stringValue).toBe("test-hostname.example.com");
    });

    it.each([
      ["single quote", "evil';DROP TABLE users;--"],
      ["double quote", 'svc"name'],
      ["semicolon", "svc;injected"],
      ["embedded newline", "svc\nname"],
    ])(
      "should also fallback when rejectSuspiciousServiceName is explicitly true and serviceName contains %s",
      async (_label, suspicious) => {
        init({
          ...baseOptions,
          serviceName: suspicious,
          rejectSuspiciousServiceName: true,
        });

        const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
        expect(serviceNameAttr?.value.stringValue).toBe("test-hostname.example.com");
      }
    );

    it.each([
      ["single quote", "evil';DROP TABLE users;--"],
      ["semicolon", "svc;injected"],
      ["less-than", "<script>"],
    ])(
      "should keep suspicious serviceName unchanged when rejectSuspiciousServiceName is explicitly false (%s)",
      async (_label, suspicious) => {
        init({
          ...baseOptions,
          serviceName: suspicious,
          rejectSuspiciousServiceName: false,
        });

        const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
        expect(serviceNameAttr?.value.stringValue).toBe(suspicious);
      }
    );

    it.each([
      ["forward slash", "myteam/myservice"],
      ["backslash", "myteam\\myservice"],
      ["spaces", "my service"],
      ["dots and hyphens", "svc-name.v2"],
    ])(
      "should keep serviceName with allowed characters like %s under the default configuration",
      async (_label, allowed) => {
        init({
          ...baseOptions,
          serviceName: allowed,
        });

        const serviceNameAttr = vars.resource.attributes.find((attr) => attr.key === SERVICE_NAME);
        expect(serviceNameAttr?.value.stringValue).toBe(allowed);
      }
    );

    it("should fallback to 'unknown' when serviceName is empty and location.hostname is not available", async () => {
      vi.resetModules();

      // Mock utils module with loc as undefined
      vi.doMock("../utils", async () => {
        const actual = await vi.importActual("../utils");
        return {
          ...actual,
          loc: undefined,
        };
      });

      const { vars: importedVars } = await import("../vars");
      const { init: importedInit } = await import("./init");
      const { SERVICE_NAME: importedServiceName } = await import("../semantic-conventions");

      importedInit({
        ...baseOptions,
        serviceName: "",
      });

      const serviceNameAttr = importedVars.resource.attributes.find((attr) => attr.key === importedServiceName);
      expect(serviceNameAttr?.value.stringValue).toBe("unknown");
    });
  });

  describe("vcs auto-detection", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    const stringAttr = (key: string) => vars.resource.attributes.find((attr) => attr.key === key)?.value.stringValue;

    it("derives full vcs resource attributes from Vercel env vars", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_PROVIDER", "github");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_OWNER", "dash0hq");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_SLUG", "dash0");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF", "main");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA", "abc123");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_PULL_REQUEST_ID", "42");

      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBe("github");
      expect(stringAttr(VCS_OWNER_NAME)).toBe("dash0hq");
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("dash0");
      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBe("https://github.com/dash0hq/dash0");
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("main");
      expect(stringAttr(VCS_REF_HEAD_REVISION)).toBe("abc123");
      expect(stringAttr(VCS_CHANGE_ID)).toBe("42");
    });

    // The 9 framework prefixes Vercel auto-prefixes its VERCEL_GIT_* system
    // vars under (per https://vercel.com/docs/environment-variables/framework-environment-variables).
    // A passing test for each confirms the literal-accessor enumeration in
    // detectVcsFromVercel is actually wired up.
    const FRAMEWORK_PREFIX_SAMPLES: Array<[label: string, prefix: string]> = [
      ["Next.js", "NEXT_PUBLIC_"],
      ["Nuxt 3", "NUXT_PUBLIC_"],
      ["Nuxt 2", "NUXT_ENV_"],
      ["Create React App", "REACT_APP_"],
      ["Gatsby", "GATSBY_"],
      ["Vite", "VITE_"],
      ["Astro / SvelteKit / Hydrogen", "PUBLIC_"],
      ["Vue CLI", "VUE_APP_"],
      ["RedwoodJS", "REDWOOD_ENV_"],
      ["Sanity Studio", "SANITY_STUDIO_"],
    ];

    it.each(FRAMEWORK_PREFIX_SAMPLES)(
      "derives Vercel vcs attributes from %s framework prefix (%s)",
      (_label, prefix) => {
        vi.stubEnv(`${prefix}VERCEL_GIT_PROVIDER`, "github");
        vi.stubEnv(`${prefix}VERCEL_GIT_REPO_OWNER`, "dash0hq");
        vi.stubEnv(`${prefix}VERCEL_GIT_REPO_SLUG`, "dash0");
        vi.stubEnv(`${prefix}VERCEL_GIT_COMMIT_REF`, "main");
        vi.stubEnv(`${prefix}VERCEL_GIT_COMMIT_SHA`, "abc123");
        vi.stubEnv(`${prefix}VERCEL_GIT_PULL_REQUEST_ID`, "42");

        init(baseOptions);

        expect(stringAttr(VCS_PROVIDER_NAME)).toBe("github");
        expect(stringAttr(VCS_OWNER_NAME)).toBe("dash0hq");
        expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("dash0");
        expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBe("https://github.com/dash0hq/dash0");
        expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("main");
        expect(stringAttr(VCS_REF_HEAD_REVISION)).toBe("abc123");
        expect(stringAttr(VCS_CHANGE_ID)).toBe("42");
      }
    );

    it.each(FRAMEWORK_PREFIX_SAMPLES)(
      "derives Netlify vcs attributes from %s framework prefix (%s)",
      (_label, prefix) => {
        vi.stubEnv(`${prefix}REPOSITORY_URL`, "https://github.com/dash0hq/dash0");
        vi.stubEnv(`${prefix}BRANCH`, "feature/x");
        vi.stubEnv(`${prefix}COMMIT_REF`, "def456");
        vi.stubEnv(`${prefix}REVIEW_ID`, "99");

        init(baseOptions);

        expect(stringAttr(VCS_PROVIDER_NAME)).toBe("github");
        expect(stringAttr(VCS_OWNER_NAME)).toBe("dash0hq");
        expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("dash0");
        expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("feature/x");
        expect(stringAttr(VCS_REF_HEAD_REVISION)).toBe("def456");
        expect(stringAttr(VCS_CHANGE_ID)).toBe("99");
      }
    );

    it("derives vcs resource attributes from Netlify env vars (parsed REPOSITORY_URL)", () => {
      vi.stubEnv("NEXT_PUBLIC_REPOSITORY_URL", "https://github.com/dash0hq/dash0.git");
      vi.stubEnv("NEXT_PUBLIC_BRANCH", "feature/x");
      vi.stubEnv("NEXT_PUBLIC_COMMIT_REF", "def456");
      vi.stubEnv("NEXT_PUBLIC_REVIEW_ID", "99");

      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBe("github");
      expect(stringAttr(VCS_OWNER_NAME)).toBe("dash0hq");
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("dash0");
      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBe("https://github.com/dash0hq/dash0.git");
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("feature/x");
      expect(stringAttr(VCS_REF_HEAD_REVISION)).toBe("def456");
      expect(stringAttr(VCS_CHANGE_ID)).toBe("99");
    });

    it("prefers Vercel values over Netlify values when both are present", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_PROVIDER", "github");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_OWNER", "vercel-owner");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_SLUG", "vercel-repo");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF", "vercel-branch");
      vi.stubEnv("NEXT_PUBLIC_REPOSITORY_URL", "https://github.com/netlify-owner/netlify-repo");
      vi.stubEnv("NEXT_PUBLIC_BRANCH", "netlify-branch");

      init(baseOptions);

      expect(stringAttr(VCS_OWNER_NAME)).toBe("vercel-owner");
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("vercel-repo");
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("vercel-branch");
    });

    it("opts.vcs overrides individual auto-detected fields", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_PROVIDER", "github");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_OWNER", "dash0hq");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_SLUG", "dash0");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF", "main");

      init({
        ...baseOptions,
        vcs: {
          refHeadName: "release/2026.06",
          changeId: "1234",
        },
      });

      expect(stringAttr(VCS_OWNER_NAME)).toBe("dash0hq");
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("release/2026.06");
      expect(stringAttr(VCS_CHANGE_ID)).toBe("1234");
    });

    it("disableVcsDetection: true emits no vcs.* resource attributes even when env vars are set", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_PROVIDER", "github");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_OWNER", "dash0hq");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA", "abc123");

      init({ ...baseOptions, disableVcsDetection: true });

      expect(stringAttr(VCS_PROVIDER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_OWNER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REF_HEAD_REVISION)).toBeUndefined();
    });

    it("disableVcsDetection: true still applies opts.vcs manual overrides", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_PROVIDER", "github");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_OWNER", "dash0hq");

      init({
        ...baseOptions,
        disableVcsDetection: true,
        vcs: { providerName: "gitlab", refHeadName: "release/1.0" },
      });

      // env-var values are suppressed
      expect(stringAttr(VCS_OWNER_NAME)).toBeUndefined();
      // manual overrides still win
      expect(stringAttr(VCS_PROVIDER_NAME)).toBe("gitlab");
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("release/1.0");
    });

    it("applies opts.vcs fields as the sole source when no env vars are set", () => {
      init({
        ...baseOptions,
        vcs: {
          providerName: "github",
          ownerName: "my-org",
          repositoryName: "my-repo",
          repositoryUrlFull: "https://github.com/my-org/my-repo",
          refHeadName: "main",
          refHeadRevision: "deadbeef",
          changeId: "7",
        },
      });

      expect(stringAttr(VCS_PROVIDER_NAME)).toBe("github");
      expect(stringAttr(VCS_OWNER_NAME)).toBe("my-org");
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("my-repo");
      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBe("https://github.com/my-org/my-repo");
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("main");
      expect(stringAttr(VCS_REF_HEAD_REVISION)).toBe("deadbeef");
      expect(stringAttr(VCS_CHANGE_ID)).toBe("7");
    });

    it("emits nothing when no env vars and no opts.vcs are provided", () => {
      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_OWNER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBeUndefined();
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REF_HEAD_REVISION)).toBeUndefined();
      expect(stringAttr(VCS_CHANGE_ID)).toBeUndefined();
    });

    it("emits only the partial attributes that are available", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA", "abc123");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF", "main");

      init(baseOptions);

      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("main");
      expect(stringAttr(VCS_REF_HEAD_REVISION)).toBe("abc123");
      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBeUndefined();
      expect(stringAttr(VCS_PROVIDER_NAME)).toBeUndefined();
    });

    it("does not derive repository URL when provider is unknown", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_PROVIDER", "someproprietary");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_OWNER", "owner");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_GIT_REPO_SLUG", "repo");

      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBe("someproprietary");
      expect(stringAttr(VCS_OWNER_NAME)).toBe("owner");
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("repo");
      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBeUndefined();
    });

    it("accepts gist.github.com as a github host alias", () => {
      vi.stubEnv("NEXT_PUBLIC_REPOSITORY_URL", "https://gist.github.com/owner/abc123");

      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBe("github");
      expect(stringAttr(VCS_OWNER_NAME)).toBe("owner");
    });

    it("rejects arbitrary github.com subdomains", () => {
      vi.stubEnv("NEXT_PUBLIC_REPOSITORY_URL", "https://evil.github.com/attacker/repo");

      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_OWNER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBeUndefined();
    });

    it("ignores a Netlify REPOSITORY_URL on an unknown host", () => {
      vi.stubEnv("NEXT_PUBLIC_REPOSITORY_URL", "https://internal-git.example.com/team/app");
      vi.stubEnv("NEXT_PUBLIC_BRANCH", "main");

      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_OWNER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBe("https://internal-git.example.com/team/app");
      expect(stringAttr(VCS_REF_HEAD_NAME)).toBe("main");
    });

    it("parses GitLab nested-group repository URLs to the last path segment", () => {
      vi.stubEnv("NEXT_PUBLIC_REPOSITORY_URL", "https://gitlab.com/group/subgroup/app.git");

      init(baseOptions);

      expect(stringAttr(VCS_PROVIDER_NAME)).toBe("gitlab");
      expect(stringAttr(VCS_OWNER_NAME)).toBe("group");
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBe("app");
    });

    it("ignores a malformed REPOSITORY_URL", () => {
      vi.stubEnv("NEXT_PUBLIC_REPOSITORY_URL", "not-a-url");

      init(baseOptions);

      expect(stringAttr(VCS_REPOSITORY_URL_FULL)).toBe("not-a-url");
      expect(stringAttr(VCS_PROVIDER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_OWNER_NAME)).toBeUndefined();
      expect(stringAttr(VCS_REPOSITORY_NAME)).toBeUndefined();
    });
  });

  describe("environment + deployment auto-detection", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    const stringAttr = (key: string) => vars.resource.attributes.find((attr) => attr.key === key)?.value.stringValue;

    // The 9 framework prefixes Vercel auto-prefixes its `VERCEL_*` system
    // vars under (per https://vercel.com/docs/environment-variables/framework-environment-variables).
    // Same matrix the VCS detection uses, sourced from the shared
    // `FrameworkPrefix` union in `./browser-env`.
    const FRAMEWORK_PREFIX_SAMPLES: Array<[label: string, prefix: string]> = [
      ["Next.js", "NEXT_PUBLIC_"],
      ["Nuxt 3", "NUXT_PUBLIC_"],
      ["Nuxt 2", "NUXT_ENV_"],
      ["Create React App", "REACT_APP_"],
      ["Gatsby", "GATSBY_"],
      ["Vite", "VITE_"],
      ["Astro / SvelteKit / Hydrogen", "PUBLIC_"],
      ["Vue CLI", "VUE_APP_"],
      ["RedwoodJS", "REDWOOD_ENV_"],
      ["Sanity Studio", "SANITY_STUDIO_"],
    ];

    it.each(FRAMEWORK_PREFIX_SAMPLES)(
      "derives environment + deployment resource attributes from %s framework prefix (%s)",
      (_label, prefix) => {
        vi.stubEnv(`${prefix}VERCEL_ENV`, "production");
        vi.stubEnv(`${prefix}VERCEL_TARGET_ENV`, "production");
        vi.stubEnv(`${prefix}VERCEL_BRANCH_URL`, "my-site-git-main.vercel.app");

        init(baseOptions);

        expect(stringAttr(DEPLOYMENT_ENVIRONMENT_NAME)).toBe("production");
        expect(stringAttr(DEPLOYMENT_NAME)).toBe("production");
        expect(stringAttr(DEPLOYMENT_ID)).toBe("my-site-git-main.vercel.app");
      }
    );

    it("opts.environment / opts.deploymentName / opts.deploymentId override env-var detection", () => {
      vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "from-env");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_TARGET_ENV", "from-env");
      vi.stubEnv("NEXT_PUBLIC_VERCEL_BRANCH_URL", "from-env");

      init({
        ...baseOptions,
        environment: "manual-environment",
        deploymentName: "manual-deployment-name",
        deploymentId: "manual-deployment-id",
      });

      expect(stringAttr(DEPLOYMENT_ENVIRONMENT_NAME)).toBe("manual-environment");
      expect(stringAttr(DEPLOYMENT_NAME)).toBe("manual-deployment-name");
      expect(stringAttr(DEPLOYMENT_ID)).toBe("manual-deployment-id");
    });

    it("emits no environment/deployment attributes when neither env vars nor opts are set", () => {
      init(baseOptions);

      expect(stringAttr(DEPLOYMENT_ENVIRONMENT_NAME)).toBeUndefined();
      expect(stringAttr(DEPLOYMENT_NAME)).toBeUndefined();
      expect(stringAttr(DEPLOYMENT_ID)).toBeUndefined();
    });
  });
});
