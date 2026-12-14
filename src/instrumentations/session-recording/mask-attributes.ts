import { SessionRecordingEvent } from "../../types/session-recording";

const RRWEB_EVENT_TYPE_FULL_SNAPSHOT = 2;
const RRWEB_EVENT_TYPE_INCREMENTAL_SNAPSHOT = 3;
const RRWEB_INCREMENTAL_SOURCE_MUTATION = 0;
const RRWEB_NODE_TYPE_ELEMENT = 2;
const ELEMENT_NODE = 1;
const BUTTON_INPUT_TYPES = ["submit", "button"];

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

export type AttributeMaskingOptions = {
  maskAttributes: string[];
  maskTextClass?: string | RegExp;
  maskTextSelector?: string;
  maskTextFn?: (text: string, element: HTMLElement | null) => string;
  /**
   * Resolves an rrweb node id to the recorded DOM node, as rrweb's `record.mirror.getNode` does.
   */
  getNode?: (id: number) => Node | null;
};

/**
 * Returns a function that masks, in place, the configured attributes of every element in an rrweb event whose text
 * rrweb masks. The value of `<input type="submit|button">` is masked there too, because it is the button's label.
 * Returns undefined when there is nothing to mask.
 */
export function newAttributeMasker(
  options: AttributeMaskingOptions
): ((event: SessionRecordingEvent) => void) | undefined {
  const names = new Set(options.maskAttributes.map((name) => name.toLowerCase()));
  if (names.size === 0) {
    return undefined;
  }

  return (event) => {
    if (event.type === RRWEB_EVENT_TYPE_FULL_SNAPSHOT) {
      maskTree((event.data as { node?: SerializedNode } | undefined)?.node);
    } else if (event.type === RRWEB_EVENT_TYPE_INCREMENTAL_SNAPSHOT) {
      const data = event.data as MutationData | undefined;
      if (data?.source !== RRWEB_INCREMENTAL_SOURCE_MUTATION) return;
      data.adds?.forEach((add) => maskTree(add.node));
      data.attributes?.forEach((change) => {
        if (change.id == null || !change.attributes) return;
        const element = resolveElement(change.id);
        maskAttributes(change.id, change.attributes, isButtonInput(element?.tagName, element?.getAttribute("type")));
      });
    }
  };

  function maskTree(node: SerializedNode | undefined): void {
    if (!node) return;
    if (node.type === RRWEB_NODE_TYPE_ELEMENT && node.id != null && node.attributes) {
      maskAttributes(node.id, node.attributes, isButtonInput(node.tagName, node.attributes["type"]));
    }
    node.childNodes?.forEach(maskTree);
  }

  function maskAttributes(id: number, attributes: Record<string, unknown>, isButton: boolean): void {
    let element: Element | null | undefined;
    let masked: boolean | undefined;
    for (const name of Object.keys(attributes)) {
      const value = attributes[name];
      if (typeof value !== "string" || value === "") continue;
      const lowerName = name.toLowerCase();
      if (!names.has(lowerName) && !(isButton && lowerName === "value")) continue;

      if (masked === undefined) {
        element = resolveElement(id);
        masked = isTextMasked(element);
      }
      if (masked) {
        attributes[name] = maskValue(value, element ?? null);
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

function isButtonInput(tagName: unknown, type: unknown): boolean {
  return (
    typeof tagName === "string" &&
    tagName.toLowerCase() === "input" &&
    typeof type === "string" &&
    BUTTON_INPUT_TYPES.includes(type.toLowerCase())
  );
}
