import type { MaybePromise } from "../maybePromise";
import type { Wildcard } from "../wildcard";

type Fn<I, O> = (input: I) => MaybePromise<O>;

// Extract input/output types
type Input<F> = F extends (arg: infer I) => Wildcard ? I : never;
type Output<F> = F extends (arg: Wildcard) => Wildcard
  ? F extends (arg: Wildcard) => Promise<infer O>
    ? O
    : ReturnType<F>
  : never;

// Detect if Wildcard function in a tuple returns a Promise
type ContainsPromise<Fns extends Wildcard[]> = Fns extends [
  infer F,
  ...infer Rest,
]
  ? ReturnType<Extract<F, Fn<Wildcard, Wildcard>>> extends Promise<Wildcard>
    ? true
    : ContainsPromise<Rest>
  : false;

// Recursively ensure input/output chaining
type Chain<Fns extends Wildcard[]> = Fns extends [
  infer F1,
  infer F2,
  ...infer Rest,
]
  ? Output<F1> extends Input<F2>
    ? [F1, ...Chain<[F2, ...Rest]>]
    : never
  : Fns;

// Compute pipeline run signature
type PipelineResult<Fns extends Wildcard[]> = Fns extends [infer First]
  ? First extends Fn<infer I, infer O>
    ? ContainsPromise<Fns> extends true
      ? (input: I) => Promise<O>
      : (input: I) => O
    : never
  : Fns extends [infer First, ...infer Rest]
    ? First extends Fn<infer I, infer O>
      ? Rest extends Wildcard[]
        ? (input: I) => ReturnType<PipelineResult<Rest>>
        : never
      : never
    : never;

class Pipeline<Fns extends Fn<Wildcard, Wildcard>[]> {
  constructor(private funcs: Chain<Fns>) {}

  run: PipelineResult<Fns> = ((input: Wildcard) => {
    let result: Wildcard = input;
    for (const fn of this.funcs) {
      result = result instanceof Promise ? result.then(fn) : fn(result);
    }
    return result;
  }) as PipelineResult<Fns>;
}

export function pipeline<Fns extends Fn<Wildcard, Wildcard>[]>(
  funcs: Chain<Fns>,
) {
  return new Pipeline(funcs);
}
