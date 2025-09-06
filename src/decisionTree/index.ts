import { ListNode, List } from "../data";
import type { Maybe } from "../maybe";
import { Publisher } from "../publisher";
import type { Wildcard } from "../wildcard";

type Rule<T, I> = {
  match: (input: T | I) => input is I;
  apply: (input: I) => unknown;
};

type Interceptor<T, I> = (input: T | I) => input is I;

/**
 * While this class represents a decision node,
 * it can be combined together,
 * to allow to go down on any expected level, representing a full-scale decision tree
 */
export class DecisionTree<T> extends Publisher<T> {
  readonly #rules: Array<Rule<T, Wildcard>>;
  #interceptors: List<{
    match: Interceptor<T, Wildcard>;
    resolve: (arg: Wildcard) => unknown;
  }> = new List();

  constructor(...rules: Array<Rule<T, Wildcard>>) {
    super();
    this.#rules = rules;
  }

  intercept<I>(
    match: Interceptor<T, I>,
    maybeTimeoutMs: Maybe<number>,
  ): Promise<I> {
    return new Promise((resolve, reject) => {
      const node = this.#interceptors.insertStart({ match, resolve });
      if (maybeTimeoutMs != null) {
        setTimeout(() => {
          reject(new TimeoutError());
          node.delete();
        }, maybeTimeoutMs);
      }
    });
  }

  async input(event: T) {
    // Try to intercept
    for (const interceptor of this.#interceptors) {
      const v = interceptor.v;
      if (v.match(event)) {
        v.resolve(event);
        interceptor.delete();
        return;
      }
    }

    // Apply decision tree
    // As it's
    for (const rule of this.#rules) {
      if (rule.match(event)) {
        rule.apply(event);
        return;
      }
    }
  }
}

export class TimeoutError extends Error {
  constructor(message = "Operation timed out") {
    super(message);
    this.name = "TimeoutError";
  }
}
