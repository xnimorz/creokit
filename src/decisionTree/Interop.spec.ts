import { expect, test } from "bun:test";
import { DecisionTree } from ".";

test("Simple test", () => {
  const tree = new DecisionTree<string | number>(
    {
      match: (x: string | number): x is number => typeof x === "number",
      apply: (n) => {
        console.log("Number squared:", n * n);
      },
    },
    {
      match: (x: string | number): x is string => typeof x === "string",
      apply: (s) => {
        console.log("String length:", s.length);
      },
    },
  );
});
