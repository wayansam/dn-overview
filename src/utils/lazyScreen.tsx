import { ComponentType, lazy } from "react";

export type LazyScreen<P extends object> = ComponentType<P> & {
  preload: () => Promise<unknown>;
};

// Like React.lazy, but once the module has loaded the screen renders straight
// away, where React.lazy would still show the Suspense fallback on its first
// render. Returning to a screen is then instant, and tests can preload every
// screen and keep rendering synchronously.
export const lazyScreen = <P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>
): LazyScreen<P> => {
  let Loaded: ComponentType<P> | undefined;
  let pending: Promise<{ default: ComponentType<P> }> | undefined;

  const preload = () => {
    pending ??= load().then((module) => {
      Loaded = module.default;
      return module;
    });
    return pending;
  };

  // lazy() types its props with ref handling the screens don't use.
  const Lazy = lazy(preload) as unknown as ComponentType<P>;
  const Screen = (props: P) =>
    Loaded ? <Loaded {...props} /> : <Lazy {...props} />;

  return Object.assign(Screen, { preload });
};
