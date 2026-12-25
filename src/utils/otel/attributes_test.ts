import { expect, describe, it } from "vitest";
import { addAttribute, toAnyValue } from "./attributes";
import { AnyValue, KeyValue } from "../../types/otlp";

describe("toAnyValue", () => {
  describe("primitive values", () => {
    it("converts string values to stringValue", () => {
      const result = toAnyValue("hello");
      expect(result).toEqual({ stringValue: "hello" });
    });

    it("converts number values to doubleValue", () => {
      const result = toAnyValue(42);
      expect(result).toEqual({ doubleValue: 42 });
    });

    it("converts boolean true to boolValue", () => {
      const result = toAnyValue(true);
      expect(result).toEqual({ boolValue: true });
    });

    it("converts boolean false to boolValue", () => {
      const result = toAnyValue(false);
      expect(result).toEqual({ boolValue: false });
    });

    it("converts zero to doubleValue", () => {
      const result = toAnyValue(0);
      expect(result).toEqual({ doubleValue: 0 });
    });

    it("converts negative numbers to doubleValue", () => {
      const result = toAnyValue(-123.45);
      expect(result).toEqual({ doubleValue: -123.45 });
    });

    it("converts empty string to stringValue", () => {
      const result = toAnyValue("");
      expect(result).toEqual({ stringValue: "" });
    });
  });

  describe("array values", () => {
    it("converts array of strings to arrayValue", () => {
      const result = toAnyValue(["a", "b", "c"]);
      expect(result).toEqual({
        arrayValue: {
          values: [{ stringValue: "a" }, { stringValue: "b" }, { stringValue: "c" }],
        },
      });
    });

    it("converts array of numbers to arrayValue", () => {
      const result = toAnyValue([1, 2, 3]);
      expect(result).toEqual({
        arrayValue: {
          values: [{ doubleValue: 1 }, { doubleValue: 2 }, { doubleValue: 3 }],
        },
      });
    });

    it("converts array of booleans to arrayValue", () => {
      const result = toAnyValue([true, false]);
      expect(result).toEqual({
        arrayValue: {
          values: [{ boolValue: true }, { boolValue: false }],
        },
      });
    });

    it("converts mixed array to arrayValue", () => {
      const result = toAnyValue([1, "hello", true]);
      expect(result).toEqual({
        arrayValue: {
          values: [{ doubleValue: 1 }, { stringValue: "hello" }, { boolValue: true }],
        },
      });
    });

    it("converts empty array to arrayValue", () => {
      const result = toAnyValue([]);
      expect(result).toEqual({
        arrayValue: {
          values: [],
        },
      });
    });
  });

  describe("object values", () => {
    it("converts simple object to kvlistValue", () => {
      const result = toAnyValue({ name: "John", age: 30 });
      expect(result).toEqual({
        kvlistValue: {
          values: [
            { key: "name", value: { stringValue: "John" } },
            { key: "age", value: { doubleValue: 30 } },
          ],
        },
      });
    });

    it("converts empty object to kvlistValue", () => {
      const result = toAnyValue({});
      expect(result).toEqual({
        kvlistValue: {
          values: [],
        },
      });
    });

    it("converts object with mixed value types", () => {
      const result = toAnyValue({
        str: "text",
        num: 42,
        bool: true,
      });
      expect(result).toEqual({
        kvlistValue: {
          values: [
            { key: "str", value: { stringValue: "text" } },
            { key: "num", value: { doubleValue: 42 } },
            { key: "bool", value: { boolValue: true } },
          ],
        },
      });
    });
  });

  describe("AnyValue passthrough", () => {
    it("returns existing AnyValue unchanged", () => {
      const anyValue: AnyValue = { stringValue: "test" };
      const result = toAnyValue(anyValue);
      expect(result).toBe(anyValue);
    });

    it("returns existing doubleValue AnyValue unchanged", () => {
      const anyValue: AnyValue = { doubleValue: 123 };
      const result = toAnyValue(anyValue);
      expect(result).toBe(anyValue);
    });

    it("returns existing boolValue AnyValue unchanged", () => {
      const anyValue: AnyValue = { boolValue: false };
      const result = toAnyValue(anyValue);
      expect(result).toBe(anyValue);
    });

    it("returns existing arrayValue AnyValue unchanged", () => {
      const anyValue: AnyValue = {
        arrayValue: {
          values: [{ stringValue: "test" }],
        },
      };
      const result = toAnyValue(anyValue);
      expect(result).toBe(anyValue);
    });

    it("returns existing kvlistValue AnyValue unchanged", () => {
      const anyValue: AnyValue = {
        kvlistValue: {
          values: [{ key: "test", value: { stringValue: "value" } }],
        },
      };
      const result = toAnyValue(anyValue);
      expect(result).toBe(anyValue);
    });
  });

  describe("undefined and null handling", () => {
    it("returns undefined for undefined", () => {
      const result = toAnyValue(undefined);
      expect(result).toBeUndefined();
    });

    it("returns undefined for null", () => {
      const result = toAnyValue(null as any);
      expect(result).toBeUndefined();
    });
  });

  describe("addAttribute", () => {
    it("adds attributes to attribute set", () => {
      const attributes: KeyValue[] = [];

      addAttribute(attributes, "some.attribute", { stringValue: "a value" });

      expect(attributes).toEqual(expect.arrayContaining([expect.objectContaining({ key: "some.attribute" })]));
    });

    it("ignores attributes without key", () => {
      const attributes: KeyValue[] = [];

      addAttribute(attributes, "", { stringValue: "a value" });

      expect(attributes).toHaveLength(0);
    });
  });
});

describe("toAnyValue with cyclic, deep or densely linked input", () => {
  // The public types only allow flat records, but untyped callers can pass anything.
  const encode = (value: unknown) => toAnyValue(value as AnyValue);

  it("replaces a cyclic object reference with a placeholder", () => {
    const parent: Record<string, unknown> = { name: "parent" };
    parent["child"] = { parent };

    expect(encode(parent)).toEqual({
      kvlistValue: {
        values: [
          { key: "name", value: { stringValue: "parent" } },
          {
            key: "child",
            value: { kvlistValue: { values: [{ key: "parent", value: { stringValue: "[Circular]" } }] } },
          },
        ],
      },
    });
  });

  it("replaces a cyclic array reference with a placeholder", () => {
    const list: unknown[] = [1];
    list.push(list);

    expect(encode(list)).toEqual({ arrayValue: { values: [{ doubleValue: 1 }, { stringValue: "[Circular]" }] } });
  });

  it("keeps repeated references that are not cyclic", () => {
    const shared = { id: 1 };
    const encodedShared = { kvlistValue: { values: [{ key: "id", value: { doubleValue: 1 } }] } };

    expect(encode([shared, shared])).toEqual({ arrayValue: { values: [encodedShared, encodedShared] } });
  });

  it("truncates input nested beyond the depth limit", () => {
    let nested: unknown = "leaf";
    for (let i = 0; i < 20; i++) nested = [nested];

    expect(JSON.stringify(encode(nested))).toContain("leaf");
    expect(JSON.stringify(encode([nested]))).not.toContain("leaf");
    expect(JSON.stringify(encode([nested]))).toContain("[Truncated]");
  });

  it("does not overflow the stack for very deep input", () => {
    let deep: unknown = "leaf";
    for (let i = 0; i < 50_000; i++) deep = [deep];

    expect(JSON.stringify(encode(deep))).toContain("[Truncated]");
  });

  it("bounds the work for densely linked objects", () => {
    const nodes: Record<string, unknown>[] = Array.from({ length: 12 }, () => ({}));
    nodes.forEach((node) => nodes.forEach((other, i) => (node[`n${i}`] = other)));

    const json = JSON.stringify(encode(nodes[0]));
    expect(json).toContain("[Truncated]");
    expect(json.length).toBeLessThan(10_000_000);
  });

  it("adds a cyclic attribute without throwing", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic["self"] = cyclic;
    const attributes: KeyValue[] = [];

    addAttribute(attributes, "context", cyclic as AnyValue);

    expect(attributes).toEqual([
      { key: "context", value: { kvlistValue: { values: [{ key: "self", value: { stringValue: "[Circular]" } }] } } },
    ]);
  });
});
