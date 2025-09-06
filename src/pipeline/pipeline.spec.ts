import { expect, test } from "bun:test";
import { pipeline } from ".";

test("Runs pipeline and returns result after the last function", () => {
  const funcA = (x: { foo: number }) => ({ ...x, bar: "hello" });

  const funcB = (x: { foo: number; bar: string }) => {
    return { ...x, baz: true };
  };

  const funcC = (x: { foo: number; bar: string; baz: boolean }) => ({
    foo: x.foo * 2,
    baz: !x.baz,
  });

  const funcD = (x: { foo: number; baz: boolean }) => ({
    test: x.foo,
  });

  const p = pipeline([funcA, funcB, funcC, funcD]);

  expect(p.run({ foo: 42 })).toEqual({ test: 84 });
});

test("Supports primitive transformations", () => {
  const double = (n: number) => n * 2;
  const toString = (n: number) => `Value: ${n}`;
  const getLength = (s: string) => s.length;

  const p = pipeline([double, toString, getLength]);

  expect(p.run(21)).toBe("Value: 42".length);
});

test("Supports async functions in the pipeline", async () => {
  const addOne = async (n: number) => n + 1;
  const square = (n: number) => n * n;
  const toStr = async (n: number) => `Result: ${n}`;

  const p = pipeline([addOne, square, toStr]);

  await expect(p.run(4)).resolves.toBe("Result: 25");
});

test("Mix of sync and async functions still works", async () => {
  const timesTwo = (n: number) => n * 2;
  const asyncAdd = async (n: number) => n + 3;
  const negate = (n: number) => -n;

  const p = pipeline([timesTwo, asyncAdd, negate]);

  await expect(p.run(5)).resolves.toBe(-13);
});

test("Throws if a sync function throws", () => {
  const ok = (n: number) => n + 1;
  const fail = (_: number) => {
    throw new Error("Boom!");
  };

  const p = pipeline([ok, fail]);

  expect(() => p.run(1)).toThrow("Boom!");
});

test("Rejects if an async function throws", async () => {
  const ok = (n: number) => n + 1;
  const failAsync = async (_: number) => {
    throw new Error("AsyncBoom!");
  };

  const p = pipeline([ok, failAsync]);

  await expect(p.run(1)).rejects.toThrow("AsyncBoom!");
});
