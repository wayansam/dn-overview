import { renderHook } from "@testing-library/react";
import { useEffectUnlessLoaded } from "./useTodoCalculator";

const setup = (isLoaded: boolean) => {
  const effect = vi.fn();
  const hook = renderHook(
    ({ from, to }: { from: number; to: number }) =>
      useEffectUnlessLoaded(effect, [from, to], isLoaded),
    { initialProps: { from: 0, to: 5 } }
  );
  return { effect, ...hook };
};

describe("useEffectUnlessLoaded", () => {
  test("runs on mount with every value marked changed", () => {
    const { effect } = setup(false);
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect).toHaveBeenLastCalledWith([true, true]);
  });

  test("skips the values a todo was loaded with", () => {
    const { effect } = setup(true);
    expect(effect).not.toHaveBeenCalled();
  });

  test("flags only the value that changed", () => {
    const { effect, rerender } = setup(true);
    rerender({ from: 0, to: 8 });
    expect(effect).toHaveBeenLastCalledWith([false, true]);
    rerender({ from: 3, to: 8 });
    expect(effect).toHaveBeenLastCalledWith([true, false]);
    expect(effect).toHaveBeenCalledTimes(2);
  });
});
