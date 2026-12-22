import { describe, expect, it, vi } from "vitest";
import * as npmPackage from "./npm-package";
import { vars } from "../vars";
import { page, SDK } from "../api/page";

describe("npm-package entrypoint", () => {
  it("applies queued script calls to the npm copy that initialized first", async () => {
    npmPackage.init({
      serviceName: "first",
      endpoint: { url: "https://example.com", authToken: "dash0_pk_test" },
      enabledInstrumentations: [],
    });
    vi.resetModules();
    vi.stubGlobal("dash0", { _q: [["addSignalAttribute", "queued", "yes"]] });
    try {
      await import("./script");
      expect(vars.signalAttributes).toContainEqual({ key: "queued", value: { stringValue: "yes" } });
    } finally {
      delete page?.[SDK];
      vi.unstubAllGlobals();
    }
  });

  it("exports startView", () => {
    expect(typeof npmPackage.startView).toBe("function");
  });

  it("exports setTraceIdPrefix", () => {
    expect(typeof npmPackage.setTraceIdPrefix).toBe("function");
  });
});
