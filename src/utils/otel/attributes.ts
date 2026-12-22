import { AnyValue, KeyValue } from "../../types/otlp";

type PrimitiveAttributeValue = string | number | boolean;
export type AttributeValueType =
  | PrimitiveAttributeValue
  | Array<PrimitiveAttributeValue>
  | Record<string, PrimitiveAttributeValue>;

const ANY_VALUE_KEYS = [
  "stringValue",
  "boolValue",
  "intValue",
  "doubleValue",
  "arrayValue",
  "kvlistValue",
  "bytesValue",
];

function isAnyValue(value: unknown): value is AnyValue {
  if (value == null || typeof value !== "object") return false;

  const keys = Object.keys(value);
  return keys.length === 1 && ANY_VALUE_KEYS.includes(keys[0]!);
}

const MAX_DEPTH = 20;
// Ancestor tracking alone still walks every path through densely linked objects (DOM nodes, React fibers).
const MAX_CONTAINERS = 10_000;

type EncodingState = { ancestors: unknown[]; containers: number };

export function toAnyValue(value: AttributeValueType | AnyValue): AnyValue;
export function toAnyValue(value?: AttributeValueType | AnyValue): AnyValue | undefined;
export function toAnyValue(value?: AttributeValueType | AnyValue): AnyValue | undefined {
  return encodeValue(value, { ancestors: [], containers: 0 });
}

function encodeValue(value: unknown, state: EncodingState): AnyValue | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "number") return { doubleValue: value };
  if (typeof value === "boolean") return { boolValue: value };
  if (typeof value !== "object") return {};
  if (isAnyValue(value)) return value;

  if (state.ancestors.includes(value)) return { stringValue: "[Circular]" };
  if (state.ancestors.length >= MAX_DEPTH || state.containers >= MAX_CONTAINERS) {
    return { stringValue: "[Truncated]" };
  }

  state.containers++;
  state.ancestors.push(value);
  const anyValue: AnyValue = Array.isArray(value)
    ? { arrayValue: { values: value.map((e) => encodeValue(e, state)!) } }
    : { kvlistValue: { values: Object.entries(value).map(([key, e]) => ({ key, value: encodeValue(e, state)! })) } };
  state.ancestors.pop();

  return anyValue;
}

export function toKeyValue(key: string, value: AttributeValueType | AnyValue): KeyValue {
  return {
    key: key,
    value: toAnyValue(value),
  };
}

/**
 * Adds a single attribute to the provided attributes array
 */
export function addAttribute(attributes: KeyValue[], key: string, value: AttributeValueType | AnyValue) {
  if (!key) return;

  attributes.push(toKeyValue(key, value));
}

/**
 * Adds multiple attributes to the provided attributes array
 */
export function addAttributes(
  /**
   * The attributes array to add to
   */
  attributes: KeyValue[],
  /**
   * Additional attributes to add
   * If no attributes are provided, nothing is added
   */
  attrs: Record<string, AttributeValueType | AnyValue> | undefined
) {
  if (!attrs) return;
  Object.entries(attrs).forEach(([key, value]) => addAttribute(attributes, key, value));
}

/**
 * Removes an attribute from the provided attributes array by its key
 */
export function removeAttribute(attributes: KeyValue[], key: string) {
  const index = attributes.findIndex((attr) => attr["key"] === key);
  if (index !== -1) {
    attributes.splice(index, 1);
  }
}

export type AttrPrefix = string | string[];
export function withPrefix(prefix?: AttrPrefix): (attr: string) => string {
  if (!prefix) return (attr) => attr;

  if (Array.isArray(prefix)) {
    return (attr) => [...prefix, attr].join(".");
  }

  return (attr) => `${prefix}.${attr}`;
}
