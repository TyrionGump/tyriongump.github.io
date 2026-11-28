import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CleanupScope } from "./cleanup-scope";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("disposal", () => {
  it("runs every registered cleanup, in registration order", () => {
    const scope = new CleanupScope();
    const order: string[] = [];
    scope.onDispose(() => order.push("first"));
    scope.onDispose(() => order.push("second"));

    scope.dispose();

    expect(order).toEqual(["first", "second"]);
    expect(scope.isDisposed).toBe(true);
  });

  it("runs each cleanup once, even if disposed twice", () => {
    const scope = new CleanupScope();
    const cleanup = vi.fn();
    scope.onDispose(cleanup);

    scope.dispose();
    scope.dispose();

    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("runs a late registration immediately rather than storing it forever", () => {
    const scope = new CleanupScope();
    scope.dispose();

    const cleanup = vi.fn();
    scope.onDispose(cleanup);

    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("still runs the other cleanups when one throws, and logs the error", () => {
    const scope = new CleanupScope();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const survivor = vi.fn();
    scope.onDispose(() => {
      throw new Error("cleanup exploded");
    });
    scope.onDispose(survivor);

    expect(() => scope.dispose()).not.toThrow();
    expect(survivor).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe("timers", () => {
  it("runs a timeout while the scope is live", () => {
    const scope = new CleanupScope();
    const callback = vi.fn();
    scope.setTimeout(callback, 10);

    vi.advanceTimersByTime(10);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  // The scope also skips a callback after dispose, so a silent callback does not prove that the timer was cleared.
  // The timer count does.
  it("clears a pending timeout on dispose rather than only swallowing it", () => {
    const scope = new CleanupScope();
    const callback = vi.fn();
    scope.setTimeout(callback, 10);
    expect(vi.getTimerCount()).toBe(1);

    scope.dispose();

    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(1000);
    expect(callback).not.toHaveBeenCalled();
  });

  it("stops an interval on dispose rather than leaking it", () => {
    const scope = new CleanupScope();
    const callback = vi.fn();
    scope.setInterval(callback, 10);

    vi.advanceTimersByTime(30);
    const beforeDispose = callback.mock.calls.length;
    scope.dispose();
    vi.advanceTimersByTime(1000);

    expect(beforeDispose).toBeGreaterThan(0);
    expect(callback).toHaveBeenCalledTimes(beforeDispose);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ignores scheduling on an already disposed scope", () => {
    const scope = new CleanupScope();
    scope.dispose();

    const timeout = vi.fn();
    const interval = vi.fn();
    scope.setTimeout(timeout, 10);
    scope.setInterval(interval, 10);
    vi.advanceTimersByTime(1000);

    expect(timeout).not.toHaveBeenCalled();
    expect(interval).not.toHaveBeenCalled();
  });
});

describe("listeners", () => {
  // The scope also skips a listener after dispose, so a silent listener does not prove that it was removed.
  // The removal must use the same arguments as the attach, or the listener stays attached.
  it("attaches a listener and removes it on dispose", () => {
    const scope = new CleanupScope();
    const target = new EventTarget();
    const addEventListener = vi.spyOn(target, "addEventListener");
    const removeEventListener = vi.spyOn(target, "removeEventListener");
    const listener = vi.fn();
    scope.addEventListener(target, "ping", listener);

    target.dispatchEvent(new Event("ping"));
    expect(listener).toHaveBeenCalledTimes(1);

    scope.dispose();
    expect(removeEventListener.mock.calls).toEqual(addEventListener.mock.calls);
    target.dispatchEvent(new Event("ping"));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("ignores an attach on an already disposed scope", () => {
    const scope = new CleanupScope();
    const target = new EventTarget();
    const listener = vi.fn();

    scope.dispose();
    scope.addEventListener(target, "ping", listener);
    target.dispatchEvent(new Event("ping"));

    expect(listener).not.toHaveBeenCalled();
  });
});

describe("delay", () => {
  it("resolves on a live scope", async () => {
    const scope = new CleanupScope();
    let resolved = false;
    void scope.delay(10).then(() => {
      resolved = true;
    });

    await vi.advanceTimersByTimeAsync(10);

    expect(resolved).toBe(true);
  });

  it("never resolves once the scope is disposed", async () => {
    const scope = new CleanupScope();
    const pending = Symbol("pending");
    const outcome = scope
      .delay(10)
      .then(() => "resolved" as const)
      .catch(() => "rejected" as const);

    scope.dispose();
    await vi.advanceTimersByTimeAsync(10_000);

    // A race against a value that is already resolved tells "still pending" apart from "rejected".
    // A rejection would be wrong too, because it would run the abandoned sequence's catch and finally blocks.
    expect(await Promise.race([outcome, Promise.resolve(pending)])).toBe(pending);
  });

  it("abandons the rest of an async sequence at the first await", async () => {
    const scope = new CleanupScope();
    const steps: string[] = [];

    void (async () => {
      steps.push("start");
      await scope.delay(10);
      steps.push("after first delay");
      await scope.delay(10);
      steps.push("after second delay");
    })();

    await vi.advanceTimersByTimeAsync(10);
    expect(steps).toEqual(["start", "after first delay"]);

    scope.dispose();
    await vi.advanceTimersByTimeAsync(10_000);

    expect(steps).toEqual(["start", "after first delay"]);
  });
});
