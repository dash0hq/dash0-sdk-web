import { afterEach, describe, expect, it } from "vitest";
import { record } from "@rrweb/record";
import { EventRedactionOptions, newEventRedactor } from "./redact-events";
import { SessionRecordingEvent } from "../../types/session-recording";
import { doc } from "../../utils";

const DEFAULT_ATTRIBUTES = ["title", "placeholder", "alt"];

describe("session recording event redaction", () => {
  let nodes: Map<number, Node>;

  afterEach(() => {
    doc!.body.innerHTML = "";
  });

  function render(html: string): void {
    doc!.body.innerHTML = html;
    nodes = new Map();
    doc!.querySelectorAll("[data-id]").forEach((el) => nodes.set(Number(el.getAttribute("data-id")), el));
  }

  function masker(options: Partial<EventRedactionOptions> = {}) {
    return newEventRedactor({
      maskAttributes: DEFAULT_ATTRIBUTES,
      maskTextClass: "dash0-mask",
      scrubUrl: (url) => url,
      getNode: (id) => nodes.get(id) ?? null,
      ...options,
    });
  }

  function element(id: number, tagName: string, attributes: Record<string, unknown>, childNodes: unknown[] = []) {
    return { type: 2, id, tagName, attributes, childNodes };
  }

  function fullSnapshot(node: unknown): SessionRecordingEvent {
    return { type: 2, timestamp: 1, data: { node, initialOffset: { top: 0, left: 0 } } };
  }

  function mutation(data: Record<string, unknown>): SessionRecordingEvent {
    return { type: 3, timestamp: 1, data: { source: 0, texts: [], removes: [], adds: [], attributes: [], ...data } };
  }

  it("masks the default attributes inside a masked element in a full snapshot", () => {
    render(`<div data-id="1" class="dash0-mask"><img data-id="2"><input data-id="3"></div><a data-id="4"></a>`);
    const img = element(2, "img", { alt: "Jane Doe", title: "Profile photo", src: "https://example.com/a.png" });
    const input = element(3, "input", { placeholder: "jane@example.com" });
    const link = element(4, "a", { title: "Visible tooltip", href: "https://example.com/x" });
    const event = fullSnapshot({
      type: 0,
      childNodes: [element(1, "div", { class: "dash0-mask" }, [img, input]), link],
    });

    masker()(event);

    expect(img.attributes).toEqual({ alt: "**** ***", title: "******* *****", src: "https://example.com/a.png" });
    expect(input.attributes).toEqual({ placeholder: "****************" });
    expect(link.attributes).toEqual({ title: "Visible tooltip", href: "https://example.com/x" });
  });

  it("masks every element when maskTextSelector is *", () => {
    render(`<a data-id="1"></a>`);
    const link = element(1, "a", { title: "Tooltip", href: "https://example.com/x" });

    masker({ maskTextSelector: "*" })(fullSnapshot(link));

    expect(link.attributes).toEqual({ title: "*******", href: "https://example.com/x" });
  });

  it("matches maskTextClass given as a RegExp on ancestors", () => {
    render(`<section class="pii-block"><span data-id="1"></span></section>`);
    const span = element(1, "span", { title: "secret" });

    masker({ maskTextClass: /^pii-/ })(fullSnapshot(span));

    expect(span.attributes["title"]).toBe("******");
  });

  it("masks attributes inside a shadow root whose host is inside a masked element", () => {
    render(`<div class="dash0-mask"><span id="host"></span></div><span id="public-host"></span>`);
    const root = doc!.getElementById("host")!.attachShadow({ mode: "open" });
    root.innerHTML = `<img alt="Jane">`;
    const publicRoot = doc!.getElementById("public-host")!.attachShadow({ mode: "open" });
    publicRoot.innerHTML = `<img alt="Logo">`;
    nodes.set(1, root.querySelector("img")!);
    nodes.set(2, publicRoot.querySelector("img")!);
    const masked = element(1, "img", { alt: "Jane" });
    const unmasked = element(2, "img", { alt: "Logo" });

    masker()(fullSnapshot({ type: 0, childNodes: [masked, unmasked] }));

    expect(masked.attributes["alt"]).toBe("****");
    expect(unmasked.attributes["alt"]).toBe("Logo");
  });

  it("masks attributes inside a same-origin iframe that is inside a masked element", () => {
    render(`<div class="dash0-mask"><iframe id="frame"></iframe></div>`);
    const frameDoc = (doc!.getElementById("frame") as HTMLIFrameElement).contentDocument!;
    frameDoc.body.innerHTML = `<input placeholder="jane@example.com">`;
    nodes.set(1, frameDoc.querySelector("input")!);
    const input = element(1, "input", { placeholder: "jane@example.com" });

    masker()(fullSnapshot(input));

    expect(input.attributes["placeholder"]).toBe("****************");
  });

  it("masks attributes wherever the real rrweb recorder masks text, shadow roots included", () => {
    doc!.body.innerHTML = `<div class="dash0-mask"><span id="host"></span></div>`;
    doc!.getElementById("host")!.attachShadow({ mode: "open" }).innerHTML = `<p title="Jane Doe">Jane Doe</p>`;
    const events: SessionRecordingEvent[] = [];
    const redact = masker({ getNode: (id) => record.mirror.getNode(id) });

    const stop = record({
      emit: (event) => {
        redact(event as SessionRecordingEvent);
        events.push(event as SessionRecordingEvent);
      },
      maskTextClass: "dash0-mask",
    });
    stop?.();

    const json = JSON.stringify(events);
    expect(json).toContain(`"title":"**** ***"`);
    expect(json).not.toContain("Jane Doe");
  });

  it("masks the label of submit, button and reset inputs, but not of other inputs", () => {
    render(
      `<form class="dash0-mask"><input data-id="1" type="submit"><input data-id="2" type="checkbox">` +
        `<input data-id="3" type="reset"></form>`
    );
    const submit = element(1, "input", { type: "submit", value: "Pay Jane" });
    const checkbox = element(2, "input", { type: "checkbox", value: "on" });
    const reset = element(3, "input", { type: "RESET", value: "Clear Jane" });

    masker()(fullSnapshot({ type: 0, childNodes: [submit, checkbox, reset] }));

    expect(submit.attributes["value"]).toBe("*** ****");
    expect(checkbox.attributes["value"]).toBe("on");
    expect(reset.attributes["value"]).toBe("***** ****");
  });

  it("masks configured attributes and uses maskTextFn", () => {
    render(`<a data-id="1" class="dash0-mask"></a>`);
    const link = element(1, "a", { "aria-label": "Jane", title: "Jane", href: "https://example.com/u/jane" });

    masker({ maskAttributes: ["aria-label", "HREF"], maskTextFn: (text) => `[${text.length}]` })(fullSnapshot(link));

    expect(link.attributes).toEqual({ "aria-label": "[4]", title: "Jane", href: "[26]" });
  });

  it("masks attributes of added nodes and attribute changes in mutations", () => {
    render(`<div class="dash0-mask"><span data-id="1"></span><img data-id="2"></div><p data-id="3"></p>`);
    const added = element(2, "img", { alt: "Jane" });
    const event = mutation({
      adds: [{ parentId: 9, nextId: null, node: added }],
      attributes: [
        { id: 1, attributes: { title: "Jane", class: "x", style: { color: "red" } } },
        { id: 3, attributes: { title: "public" } },
        { id: 1, attributes: { title: null } },
      ],
    });

    masker()(event);

    expect(added.attributes["alt"]).toBe("****");
    expect((event.data as any).attributes).toEqual([
      { id: 1, attributes: { title: "****", class: "x", style: { color: "red" } } },
      { id: 3, attributes: { title: "public" } },
      { id: 1, attributes: { title: null } },
    ]);
  });

  it("masks a button label changed by a mutation", () => {
    render(`<div class="dash0-mask"><input data-id="1" type="button"></div>`);
    const event = mutation({ attributes: [{ id: 1, attributes: { value: "Delete Jane" } }] });

    masker()(event);

    expect((event.data as any).attributes[0].attributes["value"]).toBe("****** ****");
  });

  it("ignores incremental snapshots that are not mutations", () => {
    const data = { source: 2, type: 1, id: 1, x: 1, y: 1 };
    masker()({ type: 3, timestamp: 1, data });
    expect(data).toEqual({ source: 2, type: 1, id: 1, x: 1, y: 1 });
  });

  it("fails closed when the element cannot be resolved", () => {
    const link = element(1, "a", { title: "Tooltip" });

    masker({ getNode: undefined })(fullSnapshot(link));

    expect(link.attributes["title"]).toBe("*******");
  });

  it("fails closed when maskTextSelector is invalid", () => {
    render(`<a data-id="1"></a>`);
    const link = element(1, "a", { title: "Tooltip" });

    masker({ maskTextSelector: "[[invalid" })(fullSnapshot(link));

    expect(link.attributes["title"]).toBe("*******");
  });

  it("masks no attributes for an empty attribute list", () => {
    render(`<a data-id="1"></a>`);
    const link = element(1, "a", { title: "Tooltip" });

    masker({ maskAttributes: [], maskTextSelector: "*" })(fullSnapshot(link));

    expect(link.attributes["title"]).toBe("Tooltip");
  });

  describe("url scrubbing", () => {
    const scrubUrl = (url: string) => url.replace(/\?.*$/, "?REDACTED");

    it("scrubs the page url of Meta events", () => {
      const data = { href: "https://example.com/reset?token=abc", width: 1, height: 1 };

      masker({ scrubUrl })({ type: 4, timestamp: 1, data });

      expect(data.href).toBe("https://example.com/reset?REDACTED");
    });

    it("scrubs the href of links on every element, but not of other elements or in-page anchors", () => {
      render(`<a data-id="1"></a><area data-id="2"><link data-id="3"><a data-id="4"></a>`);
      const link = element(1, "a", { href: "https://example.com/a?token=abc", title: "Public" });
      const area = element(2, "area", { href: "https://example.com/b?token=abc" });
      const stylesheet = element(3, "link", { href: "https://cdn.example.com/s.css?v=1" });
      const anchor = element(4, "a", { href: "#section?x" });

      masker({ scrubUrl })(fullSnapshot({ type: 0, childNodes: [link, area, stylesheet, anchor] }));

      expect(link.attributes).toEqual({ href: "https://example.com/a?REDACTED", title: "Public" });
      expect(area.attributes["href"]).toBe("https://example.com/b?REDACTED");
      expect(stylesheet.attributes["href"]).toBe("https://cdn.example.com/s.css?v=1");
      expect(anchor.attributes["href"]).toBe("#section?x");
    });

    it("scrubs SVG link, iframe, canonical and og:url urls, but not other links and meta tags", () => {
      const svgLink = element(1, "a", { "xlink:href": "https://example.com/svg?token=abc" });
      const iframe = element(2, "iframe", { src: "https://example.com/frame?token=abc" });
      const crossOriginIframe = element(3, "iframe", { rr_src: "https://other.com/frame?token=abc" });
      const canonical = element(4, "link", { rel: "Canonical", href: "https://example.com/page?token=abc" });
      const alternate = element(5, "link", { rel: "alternate", hreflang: "de", href: "https://example.com/de?t=1" });
      const icon = element(6, "link", { rel: "icon", href: "https://cdn.example.com/i.png?v=1" });
      const ogUrl = element(7, "meta", { property: "og:url", content: "https://example.com/page?token=abc" });
      const ogUrlByName = element(8, "meta", { name: "OG:URL", content: "https://example.com/page?token=abc" });
      const description = element(9, "meta", { name: "description", content: "https://example.com/?a=b" });
      const svgUse = element(10, "use", { "xlink:href": "https://example.com/sprite.svg?v=1#icon" });

      masker({ scrubUrl, getNode: undefined })(
        fullSnapshot({
          type: 0,
          childNodes: [
            svgLink,
            iframe,
            crossOriginIframe,
            canonical,
            alternate,
            icon,
            ogUrl,
            ogUrlByName,
            description,
            svgUse,
          ],
        })
      );

      expect(svgLink.attributes["xlink:href"]).toBe("https://example.com/svg?REDACTED");
      expect(iframe.attributes["src"]).toBe("https://example.com/frame?REDACTED");
      expect(crossOriginIframe.attributes["rr_src"]).toBe("https://other.com/frame?REDACTED");
      expect(canonical.attributes["href"]).toBe("https://example.com/page?REDACTED");
      expect(alternate.attributes["href"]).toBe("https://example.com/de?REDACTED");
      expect(icon.attributes["href"]).toBe("https://cdn.example.com/i.png?v=1");
      expect(ogUrl.attributes["content"]).toBe("https://example.com/page?REDACTED");
      expect(ogUrlByName.attributes["content"]).toBe("https://example.com/page?REDACTED");
      expect(description.attributes["content"]).toBe("https://example.com/?a=b");
      expect(svgUse.attributes["xlink:href"]).toBe("https://example.com/sprite.svg?v=1#icon");
    });

    it("scrubs canonical and og:url changes using the element's other attributes from the page", () => {
      render(`<link data-id="1" rel="canonical"><meta data-id="2" property="og:url"><meta data-id="3" name="x">`);
      const event = mutation({
        attributes: [
          { id: 1, attributes: { href: "https://example.com/a?token=abc" } },
          { id: 2, attributes: { content: "https://example.com/b?token=abc" } },
          { id: 3, attributes: { content: "https://example.com/c?a=b" } },
          { id: 3, attributes: { name: "og:url", content: "https://example.com/d?token=abc" } },
          { id: 99, attributes: { rr_src: "https://other.com/frame?token=abc" } },
        ],
      });

      masker({ scrubUrl })(event);

      expect((event.data as any).attributes.map((change: any) => change.attributes)).toEqual([
        { href: "https://example.com/a?REDACTED" },
        { content: "https://example.com/b?REDACTED" },
        { content: "https://example.com/c?a=b" },
        { name: "og:url", content: "https://example.com/d?REDACTED" },
        { rr_src: "https://other.com/frame?REDACTED" },
      ]);
    });

    it("scrubs the urls the real rrweb recorder records for SVG links, iframes and canonical links", () => {
      doc!.head.innerHTML = `<link rel="canonical" href="https://example.com/page?token=abc">`;
      doc!.body.innerHTML =
        `<svg><a xlink:href="https://example.com/svg?token=abc"><text>x</text></a></svg>` +
        `<iframe src="https://other.com/frame?token=abc"></iframe>`;
      const events: SessionRecordingEvent[] = [];
      const redact = masker({ scrubUrl, getNode: (id) => record.mirror.getNode(id) });

      const stop = record({
        emit: (event) => {
          redact(event as SessionRecordingEvent);
          events.push(event as SessionRecordingEvent);
        },
      });
      stop?.();
      doc!.head.innerHTML = "";

      const json = JSON.stringify(events);
      expect(json).toContain(`"xlink:href":"https://example.com/svg?REDACTED"`);
      expect(json).toContain(`"href":"https://example.com/page?REDACTED"`);
      expect(json).not.toContain("token=abc");
    });

    it("scrubs link hrefs in added nodes and attribute changes", () => {
      render(`<a data-id="1"></a><a data-id="2"></a><link data-id="3">`);
      const added = element(2, "a", { href: "https://example.com/added?token=abc" });
      const event = mutation({
        adds: [{ parentId: 9, nextId: null, node: added }],
        attributes: [
          { id: 1, attributes: { href: "https://example.com/changed?token=abc" } },
          { id: 3, attributes: { href: "https://cdn.example.com/s.css?v=1" } },
          { id: 99, attributes: { href: "https://example.com/unknown?token=abc" } },
        ],
      });

      masker({ scrubUrl })(event);

      expect(added.attributes["href"]).toBe("https://example.com/added?REDACTED");
      expect((event.data as any).attributes.map((change: any) => change.attributes.href)).toEqual([
        "https://example.com/changed?REDACTED",
        "https://cdn.example.com/s.css?v=1",
        "https://example.com/unknown?REDACTED",
      ]);
    });

    it("masks a scrubbed href when href is a masked attribute", () => {
      render(`<a data-id="1" class="dash0-mask"></a>`);
      const link = element(1, "a", { href: "https://x.io/?t=1" });

      masker({ scrubUrl, maskAttributes: ["href"] })(fullSnapshot(link));

      expect(link.attributes["href"]).toBe("*".repeat("https://x.io/?REDACTED".length));
    });
  });
});
