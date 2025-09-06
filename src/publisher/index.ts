export class Publisher<T> {
  #listeners = new Set<(args: T) => unknown>();

  subscribe(listener: (args: T) => unknown) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  publish(payload: T) {
    this.#listeners.forEach((fn) => fn(payload));
  }
}
