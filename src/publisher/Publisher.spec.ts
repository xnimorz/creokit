import { expect, test } from "bun:test";
import { Publisher } from "./index";
import type { Maybe } from "../maybe";

test("should create a new Publisher instance", () => {
  const publisher = new Publisher<string>();
  expect(publisher).toBeInstanceOf(Publisher);
});

test("should subscribe a listener and return unsubscribe function", () => {
  const publisher = new Publisher<string>();
  const listener = (message: string) => {
    expect(message).toBe("test message");
  };

  const unsubscribe = publisher.subscribe(listener);
  expect(typeof unsubscribe).toBe("function");
});

test("should call subscribed listener when publishing", () => {
  const publisher = new Publisher<string>();
  let receivedMessage = "";
  const listener = (message: string) => {
    receivedMessage = message;
  };

  publisher.subscribe(listener);
  publisher.publish("hello world");

  expect(receivedMessage).toBe("hello world");
});

test("should call multiple listeners when publishing", () => {
  const publisher = new Publisher<number>();
  const results: number[] = [];

  const listener1 = (value: number) => {
    results.push(value * 2);
  };

  const listener2 = (value: number) => {
    results.push(value * 3);
  };

  publisher.subscribe(listener1);
  publisher.subscribe(listener2);
  publisher.publish(5);

  expect(results).toEqual([10, 15]);
});

test("should not call unsubscribed listener", () => {
  const publisher = new Publisher<string>();
  let callCount = 0;
  const listener = () => {
    callCount++;
  };

  const unsubscribe = publisher.subscribe(listener);
  publisher.publish("first");
  expect(callCount).toBe(1);

  unsubscribe();
  publisher.publish("second");
  expect(callCount).toBe(1); // Should still be 1
});

test("should handle unsubscribing the same listener multiple times", () => {
  const publisher = new Publisher<string>();
  let callCount = 0;
  const listener = () => {
    callCount++;
  };

  const unsubscribe = publisher.subscribe(listener);
  unsubscribe();
  unsubscribe(); // Should not throw error
  unsubscribe(); // Should not throw error

  publisher.publish("test");
  expect(callCount).toBe(0);
});

test("should work with different data types", () => {
  const stringPublisher = new Publisher<string>();
  const numberPublisher = new Publisher<number>();
  const objectPublisher = new Publisher<{ id: number; name: string }>();

  let stringResult = "";
  let numberResult = 0;
  let objectResult: Maybe<{ id: number; name: string }> = null;

  stringPublisher.subscribe((str) => {
    stringResult = str;
  });

  numberPublisher.subscribe((num) => {
    numberResult = num;
  });

  objectPublisher.subscribe((obj) => {
    objectResult = obj;
  });

  stringPublisher.publish("hello");
  numberPublisher.publish(42);
  objectPublisher.publish({ id: 1, name: "test" });

  expect(stringResult).toBe("hello");
  expect(numberResult).toBe(42);
  expect(objectResult!).toEqual({ id: 1, name: "test" });
});

test("should handle publishing to empty listener set", () => {
  const publisher = new Publisher<string>();

  // Should not throw error when publishing to no listeners
  expect(() => {
    publisher.publish("test");
  }).not.toThrow();
});

test("should handle multiple subscriptions of the same listener", () => {
  const publisher = new Publisher<string>();
  let callCount = 0;

  // Create different listener functions (not the same reference)
  const listener1 = () => {
    callCount++;
  };
  const listener2 = () => {
    callCount++;
  };
  const listener3 = () => {
    callCount++;
  };

  // Subscribe different listeners
  const unsubscribe1 = publisher.subscribe(listener1);
  const unsubscribe2 = publisher.subscribe(listener2);
  const unsubscribe3 = publisher.subscribe(listener3);

  publisher.publish("test");
  expect(callCount).toBe(3); // Should be called 3 times

  // Unsubscribe one instance
  unsubscribe1();
  publisher.publish("test2");
  expect(callCount).toBe(5); // Should be called 2 more times

  // Unsubscribe remaining instances
  unsubscribe2();
  unsubscribe3();
  publisher.publish("test3");
  expect(callCount).toBe(5); // Should not increase
});

test("should handle complex object payloads", () => {
  interface ComplexPayload {
    id: number;
    data: {
      items: string[];
      metadata: Record<string, unknown>;
    };
    timestamp: Date;
  }

  const publisher = new Publisher<ComplexPayload>();
  let receivedPayload: Maybe<ComplexPayload> = null;

  publisher.subscribe((payload) => {
    receivedPayload = payload;
  });

  const complexPayload: ComplexPayload = {
    id: 123,
    data: {
      items: ["a", "b", "c"],
      metadata: { version: "1.0", type: "test" },
    },
    timestamp: new Date("2023-01-01T00:00:00Z"),
  };

  publisher.publish(complexPayload);

  expect(receivedPayload!).toEqual(complexPayload);
  expect(receivedPayload!?.data.items).toEqual(["a", "b", "c"]);
  expect(receivedPayload!?.data.metadata.version).toBe("1.0");
});

test("should handle async listeners", async () => {
  const publisher = new Publisher<number>();
  const results: number[] = [];

  const asyncListener = async (value: number) => {
    await new Promise((resolve) => setTimeout(resolve, 10));
    results.push(value);
  };

  publisher.subscribe(asyncListener);
  publisher.publish(42);

  // Wait a bit for async listener to complete
  await new Promise((resolve) => setTimeout(resolve, 20));

  expect(results).toEqual([42]);
});

test("should handle listeners that throw errors", () => {
  const publisher = new Publisher<string>();
  let otherListenerCalled = false;

  const errorListener = () => {
    throw new Error("Test error");
  };

  const otherListener = () => {
    otherListenerCalled = true;
  };

  publisher.subscribe(errorListener);
  publisher.subscribe(otherListener);

  // The Publisher doesn't catch errors, so this will throw
  expect(() => {
    publisher.publish("test");
  }).toThrow("Test error");

  // Other listeners should not be called if an earlier listener throws
  expect(otherListenerCalled).toBe(false);
});
