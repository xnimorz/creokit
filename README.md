# CreoKit

TypeScript utility library with functional programming tools, data structures, and reactive patterns.

## Installation

```bash
bun install
```

## API Reference

### Data Structures

#### `data` - Linked List & Map
O(1) insertion/deletion with node-based operations and memory-safe cleanup.

```typescript
import { List, LinkedMap, listFromIterable, linkedMapFromIterable } from './src/data';

// Doubly-linked list
const list = new List<string>();
list.insertStart("a").insertNext("b").insertEnd("c");
list.at(0)?.v; // "a" (supports negative indexing)
[...list].map(n => n.v); // ["a", "b", "c"]

// Linked map with unique keys
const map = new LinkedMap<User, 'id'>('id');
map.insertEnd({ id: 1, name: "Alice" });
map.get(1)?.v; // O(1) lookup
map.size(); // 1

// Factory functions
const fromArray = listFromIterable([1, 2, 3]);
const fromMap = linkedMapFromIterable(users, 'id');
```

**Exports:** `List<T>`, `LinkedMap<T, K>`, `INode<T>`, `IList<T>`, `listFromIterable()`, `linkedMapFromIterable()`

### Functional Programming

#### `maybe` - Optional Values
Type-safe nullable handling with utilities.

```typescript
import { Maybe, nonNull, withDefault } from './src/maybe';

function process(user: Maybe<User>) {
  nonNull(user, "Required"); // throws if null/undefined
  return withDefault(user.name, "Anonymous");
}
```

**Exports:** `Maybe<T>`, `Just<T>`, `None`, `nonNull()`, `withDefault()`

#### `maybePromise` - Async Union
Type for functions returning values or Promises.

```typescript
import { MaybePromise } from './src/maybePromise';
type AsyncFn<T> = (input: T) => MaybePromise<T>;
```

#### `pipeline` - Function Composition
Type-safe function chaining with automatic async handling.

```typescript
import { pipeline } from './src/pipeline';

const process = pipeline([
  (x: { foo: number }) => ({ ...x, bar: "hello" }),
  async (x: { foo: number; bar: string }) => ({ ...x, processed: true })
]);

const result = await process.run({ foo: 42 });
// Type: { foo: number; bar: string; processed: boolean }
```

**Exports:** `pipeline()`

### Reactive Patterns

#### `publisher` - Event System
Simple publish-subscribe with type safety.

```typescript
import { Publisher } from './src/publisher';

const bus = new Publisher<string>();
const unsubscribe = bus.subscribe(msg => console.log(msg));
bus.publish("Hello");
unsubscribe();
```

**Exports:** `Publisher<T>`

#### `decisionTree` - Rule Engine
Pattern matching with interceptors and timeouts.

```typescript
import { DecisionTree, TimeoutError } from './src/decisionTree';

const router = new DecisionTree<Request>();

// Rules
router.rule({
  match: (req): req is GetRequest => req.method === 'GET',
  apply: req => handleGet(req)
});

// Interceptors
const result = await router.intercept(
  (req): req is SpecialRequest => req.type === 'special',
  5000 // timeout
);

await router.input(request);
```

**Exports:** `DecisionTree<T>`, `TimeoutError`

### Utilities

#### `shallowEqual` - Object Comparison
```typescript
import { shallowEqual } from './src/shallowEqual';
shallowEqual({ a: 1 }, { a: 1 }); // true
```

#### `simpleId` - ID Generation
```typescript
import { generateNextKey } from './src/simpleId';
generateNextKey(0); // "c:0:0"
```

#### `null` - Null Utilities
```typescript
import { _, emptyFn } from './src/null';
const value = condition ? "data" : _;
button.onClick = emptyFn;
```

#### `wildcard` - Type Alias
```typescript
import { Wildcard } from './src/wildcard';
function handle(data: Wildcard) { /* any type */ }
```

## Development

```bash
bun test        # Run tests
bun run src/index.ts  # Run main file
```

Built with [Bun](https://bun.sh) v1.2.8.
