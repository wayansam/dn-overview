import { trackEvent } from "./trackEvent.util";

afterEach(() => {
  delete window.gtag;
});

test("sends the event when gtag is there, and does nothing otherwise", () => {
  expect(() => trackEvent("logout")).not.toThrow();
  window.gtag = vi.fn();
  trackEvent("login", { method: "discord" });
  expect(window.gtag).toHaveBeenCalledWith("event", "login", {
    method: "discord",
  });
});
