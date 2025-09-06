import { expect, test } from "bun:test";
import { DecisionTree, TimeoutError } from "./index";
import type { Maybe } from "../maybe";

// Test data types
type TestEvent = string | number | { type: string; value: any };

test("DecisionTree applies matching rules in order", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("string-rule");
    },
  });

  tree.rule({
    match: (input: TestEvent): input is number => typeof input === "number",
    apply: (input: number) => {
      appliedRules.push("number-rule");
    },
  });

  await tree.input("test");
  await tree.input(42);

  expect(appliedRules).toEqual(["string-rule", "number-rule"]);
});

test("DecisionTree applies only first matching rule", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("first-string-rule");
    },
  });

  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("second-string-rule");
    },
  });

  await tree.input("test");

  expect(appliedRules).toEqual(["first-string-rule"]);
});

test("DecisionTree handles no matching rules gracefully", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("string-rule");
    },
  });

  // Input that doesn't match any rule
  await tree.input(42);

  expect(appliedRules).toEqual([]);
});

test("DecisionTree interceptor resolves with matching input", async () => {
  const tree = new DecisionTree<TestEvent>();

  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    null,
  );

  // Resolve the interceptor
  tree.input("test");

  const result = await interceptorPromise;
  expect(result).toBe("test");
});

test("DecisionTree interceptor rejects non-matching input", async () => {
  const tree = new DecisionTree<TestEvent>();

  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    null,
  );

  // Input that doesn't match interceptor
  tree.input(42);

  // The promise should not resolve
  let resolved = false;
  interceptorPromise.then(() => {
    resolved = true;
  });

  // Wait a bit to ensure it doesn't resolve
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(resolved).toBe(false);
});

test("DecisionTree interceptor with timeout rejects after timeout", async () => {
  const tree = new DecisionTree<TestEvent>();

  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    50, // 50ms timeout
  );

  // Don't provide matching input, let it timeout
  try {
    await interceptorPromise;
    expect(true).toBe(false); // Should not reach here
  } catch (error) {
    expect(error).toBeInstanceOf(TimeoutError);
    expect((error as Error).message).toBe("Operation timed out");
  }
});

test("DecisionTree interceptor with timeout resolves before timeout", async () => {
  const tree = new DecisionTree<TestEvent>();

  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    100, // 100ms timeout
  );

  // Provide matching input before timeout
  setTimeout(() => {
    tree.input("test");
  }, 10);

  const result = await interceptorPromise;
  expect(result).toBe("test");
});

test("DecisionTree interceptor is removed after resolution", async () => {
  const tree = new DecisionTree<TestEvent>();

  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    null,
  );

  // Resolve the interceptor
  tree.input("test");
  await interceptorPromise;

  // Add a rule that would match the same input
  const appliedRules: string[] = [];
  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("rule-after-interceptor");
    },
  });

  // Input the same value again - should now match the rule
  await tree.input("test");

  expect(appliedRules).toEqual(["rule-after-interceptor"]);
});

test("DecisionTree interceptor takes priority over rules", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  // Add a rule first
  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("rule");
    },
  });

  // Add an interceptor
  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    null,
  );

  // Input matching both - interceptor should take priority
  tree.input("test");

  const result = await interceptorPromise;
  expect(result).toBe("test");
  expect(appliedRules).toEqual([]); // Rule should not be applied
});

test("DecisionTree handles multiple interceptors", async () => {
  const tree = new DecisionTree<TestEvent>();

  const stringInterceptor = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    null,
  );

  const numberInterceptor = tree.intercept(
    (input: TestEvent): input is number => typeof input === "number",
    null,
  );

  // Resolve string interceptor
  tree.input("test");
  const stringResult = await stringInterceptor;
  expect(stringResult).toBe("test");

  // Resolve number interceptor
  tree.input(42);
  const numberResult = await numberInterceptor;
  expect(numberResult).toBe(42);
});

test("DecisionTree handles complex object matching", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  tree.rule({
    match: (input: TestEvent): input is { type: string; value: any } =>
      typeof input === "object" && input !== null && "type" in input,
    apply: (input: { type: string; value: any }) => {
      appliedRules.push(`object-rule-${input.type}`);
    },
  });

  await tree.input({ type: "user", value: "john" });
  await tree.input({ type: "admin", value: "jane" });

  expect(appliedRules).toEqual(["object-rule-user", "object-rule-admin"]);
});

test("DecisionTree handles empty input gracefully", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("string-rule");
    },
  });

  // Input empty string
  await tree.input("");

  expect(appliedRules).toEqual(["string-rule"]);
});

test("DecisionTree handles null and undefined input", async () => {
  const tree = new DecisionTree<Maybe<TestEvent>>();
  const appliedRules: string[] = [];

  tree.rule({
    match: (input: Maybe<TestEvent>): input is null => input === null,
    apply: (input: null) => {
      appliedRules.push("null-rule");
    },
  });

  tree.rule({
    match: (input: Maybe<TestEvent>): input is undefined => input === undefined,
    apply: (input: undefined) => {
      appliedRules.push("undefined-rule");
    },
  });

  await tree.input(null);
  await tree.input(undefined);

  expect(appliedRules).toEqual(["null-rule", "undefined-rule"]);
});

test("TimeoutError has correct properties", () => {
  const error = new TimeoutError();
  expect(error).toBeInstanceOf(Error);
  expect(error).toBeInstanceOf(TimeoutError);
  expect(error.name).toBe("TimeoutError");
  expect(error.message).toBe("Operation timed out");
});

test("TimeoutError accepts custom message", () => {
  const customMessage = "Custom timeout message";
  const error = new TimeoutError(customMessage);
  expect(error.message).toBe(customMessage);
  expect(error.name).toBe("TimeoutError");
});

test("DecisionTree handles multiple rules with same priority", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  // Add multiple rules that could match the same input
  tree.rule({
    match: (input: TestEvent): input is string =>
      typeof input === "string" && input.length > 0,
    apply: (input: string) => {
      appliedRules.push("non-empty-string-rule");
    },
  });

  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("any-string-rule");
    },
  });

  await tree.input("test");

  // Only the first matching rule should be applied
  expect(appliedRules).toEqual(["non-empty-string-rule"]);
});

test("DecisionTree interceptor with immediate timeout", async () => {
  const tree = new DecisionTree<TestEvent>();

  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    0, // Immediate timeout
  );

  try {
    await interceptorPromise;
    expect(true).toBe(false); // Should not reach here
  } catch (error) {
    expect(error).toBeInstanceOf(TimeoutError);
  }
});

test("DecisionTree handles rapid successive inputs", async () => {
  const tree = new DecisionTree<TestEvent>();
  const appliedRules: string[] = [];

  tree.rule({
    match: (input: TestEvent): input is number => typeof input === "number",
    apply: (input: number) => {
      appliedRules.push(`number-${input}`);
    },
  });

  // Rapidly input multiple values
  await tree.input(1);
  await tree.input(2);
  await tree.input(3);

  expect(appliedRules).toEqual(["number-1", "number-2", "number-3"]);
});

test("DecisionTree interceptor cleanup after timeout", async () => {
  const tree = new DecisionTree<TestEvent>();

  const interceptorPromise = tree.intercept(
    (input: TestEvent): input is string => typeof input === "string",
    10, // Short timeout
  );

  // Let it timeout
  try {
    await interceptorPromise;
  } catch (error) {
    // Expected timeout
  }

  // Add a rule that would match the same input
  const appliedRules: string[] = [];
  tree.rule({
    match: (input: TestEvent): input is string => typeof input === "string",
    apply: (input: string) => {
      appliedRules.push("rule-after-timeout");
    },
  });

  // Input the same value - should now match the rule since interceptor was cleaned up
  await tree.input("test");

  expect(appliedRules).toEqual(["rule-after-timeout"]);
});
