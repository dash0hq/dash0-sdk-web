import { SessionRecordingEvent } from "../../types/session-recording";

const RRWEB_EVENT_TYPE_FULL_SNAPSHOT = 2;
const RRWEB_EVENT_TYPE_INCREMENTAL_SNAPSHOT = 3;
const RRWEB_EVENT_TYPE_META = 4;
const RRWEB_INCREMENTAL_SOURCE_MUTATION = 0;
const RRWEB_NODE_TYPE_ELEMENT = 2;
const ELEMENT_NODE = 1;
const BUTTON_INPUT_TYPES = ["submit", "button"];
const LINK_TAGS = ["a", "area"];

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
  type: unknown;
};

export type EventRedactionOptions = {
  maskAttributes: string[];
  maskTextClass?: string | RegExp;
  maskTextSelector?: string;
  maskTextFn?: (text: string, element: HTMLElement | null) => string;
  /**
   * Applied to the page url of Meta events and to the `href` of every `<a>` and `<area>`.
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
 * - the page url and the `href` of links pass through `scrubUrl`, on every element;
 * - the attributes in `maskAttributes` are masked on every element whose text rrweb masks, and so is the value of
 *   `<input type="submit|button">`, because it is the button's label.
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
        redactAttributes(change.id, change.attributes, {
          tagName: element?.tagName,
          type: element?.getAttribute("type"),
        });
      });
    }
  };

  function redactTree(node: SerializedNode | undefined): void {
    if (!node) return;
    if (node.type === RRWEB_NODE_TYPE_ELEMENT && node.id != null && node.attributes) {
      redactAttributes(node.id, node.attributes, { tagName: node.tagName, type: node.attributes["type"] });
    }
    node.childNodes?.forEach(redactTree);
  }

  // `element.tagName` is undefined when the recorder cannot resolve the element. Its `href` is then scrubbed as a
  // link's, so an unknown element fails closed.
  function redactAttributes(id: number, attributes: Record<string, unknown>, element: ElementInfo): void {
    const tagName = element.tagName?.toLowerCase();
    const isLink = tagName === undefined || LINK_TAGS.includes(tagName);
    const isButton = tagName === "input" && typeof element.type === "string" && isButtonType(element.type);

    let domElement: Element | null | undefined;
    let textMasked: boolean | undefined;
    for (const name of Object.keys(attributes)) {
      let value = attributes[name];
      if (typeof value !== "string" || value === "") continue;
      const lowerName = name.toLowerCase();

      if (isLink && lowerName === "href" && !value.startsWith("#")) {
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

  // Mirrors rrweb's `needMaskingText` with `checkAncestors`, except that it fails closed: an element the recorder
  // cannot resolve, or a selector that throws, masks the attribute.
  function isTextMasked(element: Element | null): boolean {
    if (!element) return true;
    try {
      const { maskTextClass, maskTextSelector } = options;
      if (typeof maskTextClass === "string") {
        if (maskTextClass && element.closest(`.${maskTextClass}`)) return true;
      } else if (maskTextClass && classMatchesRegex(element, maskTextClass)) {
        return true;
      }
      return !!maskTextSelector && element.closest(maskTextSelector) != null;
    } catch {
      return true;
    }
  }

  function maskValue(value: string, element: Element | null): string {
    return options.maskTextFn ? options.maskTextFn(value, element as HTMLElement | null) : value.replace(/\S/g, "*");
  }
}

function classMatchesRegex(element: Element | null, regex: RegExp): boolean {
  for (let el = element; el; el = el.parentElement) {
    for (let i = el.classList.length; i--; ) {
      if (regex.test(el.classList[i]!)) return true;
    }
  }
  return false;
}

function isButtonType(type: string): boolean {
  return BUTTON_INPUT_TYPES.includes(type.toLowerCase());
}
