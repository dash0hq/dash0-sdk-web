import { SessionRecordingEvent } from "../../types/session-recording";

const RRWEB_EVENT_TYPE_FULL_SNAPSHOT = 2;
const RRWEB_EVENT_TYPE_INCREMENTAL_SNAPSHOT = 3;
const RRWEB_EVENT_TYPE_META = 4;
const RRWEB_INCREMENTAL_SOURCE_MUTATION = 0;
const RRWEB_NODE_TYPE_ELEMENT = 2;
const ELEMENT_NODE = 1;
const DOCUMENT_NODE = 9;
const DOCUMENT_FRAGMENT_NODE = 11;
const BUTTON_INPUT_TYPES = ["submit", "button", "reset"];
const NO_URL_ATTRIBUTES: readonly string[] = [];
const LINK_URL_ATTRIBUTES = ["href", "xlink:href"];
// rrweb records the `src` of a cross-origin iframe as `rr_src`.
const IFRAME_URL_ATTRIBUTES = ["src", "rr_src"];
const UNKNOWN_ELEMENT_URL_ATTRIBUTES = [...LINK_URL_ATTRIBUTES, ...IFRAME_URL_ATTRIBUTES];
const PAGE_URL_LINK_RELS = ["canonical", "alternate"];
const PAGE_URL_META_NAME = "og:url";

type SerializedNode = {
  type?: number;
  id?: number;
  tagName?: string;
  attributes?: Record<string, unknown>;
  childNodes?: SerializedNode[];
};

type MutationData = {
  source?: number;
  attributes?: { id?: number; attributes?: Record<string, unknown> }[];
  adds?: { node?: SerializedNode }[];
};

type ElementInfo = {
  tagName: string | undefined;
  getAttribute: (name: string) => unknown;
};

export type EventRedactionOptions = {
  maskAttributes: string[];
  maskTextClass?: string | RegExp;
  maskTextSelector?: string;
  maskTextFn?: (text: string, element: HTMLElement | null) => string;
  /**
   * Applied to the page url of Meta events, the `href` and `xlink:href` of every `<a>` and `<area>`, the `src` of
   * every `<iframe>`, the `href` of `<link rel="canonical|alternate">` and the `content` of `<meta property="og:url">`.
   */
  scrubUrl: (url: string) => string;
  /**
   * Resolves an rrweb node id to the recorded DOM node, as rrweb's `record.mirror.getNode` does.
   */
  getNode?: (id: number) => Node | null;
};

/**
 * Returns a function that redacts an rrweb event in place before it leaves the browser:
 *
 * - the page url and the urls of links, iframes and elements that repeat the page url pass through `scrubUrl`, on
 *   every element;
 * - the attributes in `maskAttributes` are masked on every element whose text rrweb masks, and so is the value of
 *   `<input type="submit|button|reset">`, because it is the button's label.
 */
export function newEventRedactor(options: EventRedactionOptions): (event: SessionRecordingEvent) => void {
  const maskedNames = new Set(options.maskAttributes.map((name) => name.toLowerCase()));

  return (event) => {
    if (event.type === RRWEB_EVENT_TYPE_META) {
      const data = event.data as { href?: unknown } | undefined;
      if (data && typeof data.href === "string") data.href = options.scrubUrl(data.href);
    } else if (event.type === RRWEB_EVENT_TYPE_FULL_SNAPSHOT) {
      redactTree((event.data as { node?: SerializedNode } | undefined)?.node);
    } else if (event.type === RRWEB_EVENT_TYPE_INCREMENTAL_SNAPSHOT) {
      const data = event.data as MutationData | undefined;
      if (data?.source !== RRWEB_INCREMENTAL_SOURCE_MUTATION) return;
      data.adds?.forEach((add) => redactTree(add.node));
      data.attributes?.forEach((change) => {
        if (change.id == null || !change.attributes) return;
        const element = resolveElement(change.id);
        const changed = change.attributes;
        redactAttributes(change.id, changed, {
          tagName: element?.tagName,
          getAttribute: (name) => (name in changed ? changed[name] : element?.getAttribute(name)),
        });
      });
    }
  };

  function redactTree(node: SerializedNode | undefined): void {
    if (!node) return;
    if (node.type === RRWEB_NODE_TYPE_ELEMENT && node.id != null && node.attributes) {
      const attributes = node.attributes;
      redactAttributes(node.id, attributes, { tagName: node.tagName, getAttribute: (name) => attributes[name] });
    }
    node.childNodes?.forEach(redactTree);
  }

  function redactAttributes(id: number, attributes: Record<string, unknown>, element: ElementInfo): void {
    const urlNames = urlAttributeNames(element);
    const type = element.getAttribute("type");
    const isButton = element.tagName?.toLowerCase() === "input" && typeof type === "string" && isButtonType(type);

    let domElement: Element | null | undefined;
    let textMasked: boolean | undefined;
    for (const name of Object.keys(attributes)) {
      let value = attributes[name];
      if (typeof value !== "string" || value === "") continue;
      const lowerName = name.toLowerCase();

      if (urlNames.includes(lowerName) && !value.startsWith("#")) {
        value = options.scrubUrl(value);
        attributes[name] = value;
      }

      if (!maskedNames.has(lowerName) && !(isButton && lowerName === "value")) continue;
      if (textMasked === undefined) {
        domElement = resolveElement(id);
        textMasked = isTextMasked(domElement);
      }
      if (textMasked) {
        attributes[name] = maskValue(value as string, domElement ?? null);
      }
    }
  }

  function resolveElement(id: number): Element | null {
    const node = options.getNode?.(id);
    return node?.nodeType === ELEMENT_NODE ? (node as Element) : null;
  }

  // Mirrors rrweb's snapshot, which masks the text of an element when it or any ancestor matches, and passes that
  // down into shadow roots and same-origin iframes. Fails closed: an element the recorder cannot resolve, or a
  // selector that throws, masks the attribute.
  function isTextMasked(element: Element | null): boolean {
    if (!element) return true;
    try {
      for (let el: Element | null = element; el; el = composedParent(el)) {
        if (masksText(el)) return true;
      }
      return false;
    } catch {
      return true;
    }
  }

  function masksText(element: Element): boolean {
    const { maskTextClass, maskTextSelector } = options;
    if (typeof maskTextClass === "string") {
      if (maskTextClass && element.classList.contains(maskTextClass)) return true;
    } else if (maskTextClass && classMatchesRegex(element, maskTextClass)) {
      return true;
    }
    return !!maskTextSelector && element.matches(maskTextSelector);
  }

  function maskValue(value: string, element: Element | null): string {
    return options.maskTextFn ? options.maskTextFn(value, element as HTMLElement | null) : value.replace(/\S/g, "*");
  }
}

function composedParent(element: Element): Element | null {
  if (element.parentElement) return element.parentElement;
  const parent = element.parentNode;
  if (parent?.nodeType === DOCUMENT_FRAGMENT_NODE) return (parent as ShadowRoot).host ?? null;
  if (parent?.nodeType === DOCUMENT_NODE) return (parent as Document).defaultView?.frameElement ?? null;
  return null;
}

function classMatchesRegex(element: Element, regex: RegExp): boolean {
  for (let i = element.classList.length; i--; ) {
    if (regex.test(element.classList[i]!)) return true;
  }
  return false;
}

// `element.tagName` is undefined when the recorder cannot resolve the element. Its link and iframe urls are then
// scrubbed, so an unknown element fails closed.
function urlAttributeNames(element: ElementInfo): readonly string[] {
  switch (element.tagName?.toLowerCase()) {
    case undefined:
      return UNKNOWN_ELEMENT_URL_ATTRIBUTES;
    case "a":
    case "area":
      return LINK_URL_ATTRIBUTES;
    case "iframe":
      return IFRAME_URL_ATTRIBUTES;
    case "link":
      return hasToken(element.getAttribute("rel"), PAGE_URL_LINK_RELS) ? ["href"] : NO_URL_ATTRIBUTES;
    case "meta":
      return isPageUrlMeta(element) ? ["content"] : NO_URL_ATTRIBUTES;
    default:
      return NO_URL_ATTRIBUTES;
  }
}

function hasToken(value: unknown, tokens: string[]): boolean {
  return (
    typeof value === "string" &&
    value
      .toLowerCase()
      .split(/\s+/)
      .some((token) => tokens.includes(token))
  );
}

function isPageUrlMeta(element: ElementInfo): boolean {
  return [element.getAttribute("property"), element.getAttribute("name")].some(
    (value) => typeof value === "string" && value.toLowerCase() === PAGE_URL_META_NAME
  );
}

function isButtonType(type: string): boolean {
  return BUTTON_INPUT_TYPES.includes(type.toLowerCase());
}
