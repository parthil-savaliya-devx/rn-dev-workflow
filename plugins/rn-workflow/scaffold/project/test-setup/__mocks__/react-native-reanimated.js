/* eslint-env jest */

// Jest manual mock for react-native-reanimated (applied automatically from the
// root __mocks__/). No UI thread in Jest: animations settle synchronously.
const React = require('react');

const { View, Text, Image, ScrollView, FlatList } = require('react-native');

const wrap = Component => {
  const W = React.forwardRef((props, ref) =>
    React.createElement(Component, { ...props, ref }),
  );
  W.displayName = `Animated.${
    Component.displayName || Component.name || 'Component'
  }`;
  return W;
};

// Reactions (useAnimatedReaction) re-run whenever a shared value is written,
// as on the UI thread — but synchronously, and never re-entrantly.
const reactions = new Set();
let notifying = false;
const notifyReactions = () => {
  if (notifying) return;
  notifying = true;
  try {
    reactions.forEach(run => run());
  } finally {
    notifying = false;
  }
};
const makeSharedValue = initial => {
  let current = initial;
  return {
    get value() {
      return current;
    },
    set value(next) {
      current = next;
      notifyReactions();
    },
    get: () => current,
    set: next => {
      current = typeof next === 'function' ? next(current) : next;
      notifyReactions();
    },
  };
};

// Frame callbacks (useFrameCallback). There is no frame loop here: a test
// moves the clock with `__advanceFrame(ms)`, which runs every active callback
// once. As the real registry, the first frame after a start or a resume has no
// `timeSincePreviousFrame`, and pausing forgets the start.
let frameClock = 0;
const frameCallbacks = new Set();

const Animated = {
  View: wrap(View),
  Text: wrap(Text),
  Image: wrap(Image),
  ScrollView: wrap(ScrollView),
  FlatList: wrap(FlatList),
  createAnimatedComponent: C => wrap(C),
};

const builder = {};
for (const method of [
  'duration',
  'delay',
  'easing',
  'springify',
  'damping',
  'stiffness',
  'withInitialValues',
  'withCallback',
  'reduceMotion',
]) {
  builder[method] = () => builder;
}

module.exports = {
  __esModule: true,
  default: Animated,
  ...Animated,
  Easing: {
    linear: () => 0,
    ease: () => 0,
    in: () => 0,
    out: () => 0,
    inOut: () => 0,
    // The real one returns an EasingFunctionFactory, which `withTiming` unwraps.
    // Shape matters here: passing a bare function where a factory is expected is
    // exactly the kind of mismatch that only shows up on a device.
    bezier: () => ({ factory: () => t => t }),
    // The plain function a worklet calls itself.
    bezierFn: () => t => t,
  },
  // Reduced motion can be a real branch in production code, so it needs to be
  // overridable per test.
  useReducedMotion: () => false,
  // The library's own enum values (commonTypes / interpolation), so code that
  // passes them to withTiming / interpolate reads the same strings here.
  ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
  Extrapolation: { IDENTITY: 'identity', CLAMP: 'clamp', EXTEND: 'extend' },
  // Identity MUST be stable across renders, like the real hook: a shared value
  // is a legitimate `useEffect` dependency, and a fresh object per render turns
  // any such effect into an infinite update loop. (Returning a bare literal here
  // looked fine only because no component had listed one as a dep yet.)
  useSharedValue: initial => {
    const ref = React.useRef(null);
    if (ref.current === null) ref.current = makeSharedValue(initial);
    return ref.current;
  },
  // A shared value made outside a component, as the real `makeMutable`.
  makeMutable: initial => makeSharedValue(initial),
  // Like the real hook: `react(current, previous)` runs after mount and again
  // whenever a shared value it reads is written (here: any write). The latest
  // closures are used, as the worklet plugin captures them on each render.
  useAnimatedReaction: (prepare, react) => {
    const latest = React.useRef({ prepare, react });
    latest.current = { prepare, react };
    React.useEffect(() => {
      let previous = null;
      const run = () => {
        const next = latest.current.prepare();
        latest.current.react(next, previous);
        previous = next;
      };
      run();
      reactions.add(run);
      return () => {
        reactions.delete(run);
      };
    }, []);
  },
  // Like the real hook: one stable handle, inactive until `setActive(true)`
  // unless `autostart`. A new callback is a new registration, as the real
  // hook's: its first frame carries no `timeSincePreviousFrame`.
  useFrameCallback: (callback, autostart = true) => {
    const ref = React.useRef(null);
    if (ref.current === null) {
      const entry = { callback, startTime: null, previous: null };
      entry.handle = {
        isActive: autostart,
        callbackId: 0,
        setActive: isActive => {
          if (!isActive) entry.startTime = null;
          entry.handle.isActive = isActive;
        },
      };
      ref.current = entry;
    }
    if (ref.current.callback !== callback) ref.current.startTime = null;
    ref.current.callback = callback;
    React.useEffect(() => {
      const entry = ref.current;
      frameCallbacks.add(entry);
      return () => {
        frameCallbacks.delete(entry);
      };
    }, []);
    return ref.current.handle;
  },
  // Test-only: the frame loop the mock has none of.
  __advanceFrame: ms => {
    frameClock += ms;
    frameCallbacks.forEach(entry => {
      if (!entry.handle.isActive) return;
      if (entry.startTime === null) {
        entry.startTime = frameClock;
        entry.previous = frameClock;
        entry.callback({
          timestamp: frameClock,
          timeSincePreviousFrame: null,
          timeSinceFirstFrame: 0,
        });
        return;
      }
      const delta = frameClock - entry.previous;
      entry.previous = frameClock;
      entry.callback({
        timestamp: frameClock,
        timeSincePreviousFrame: delta,
        timeSinceFirstFrame: frameClock - entry.startTime,
      });
    });
  },
  useAnimatedStyle: fn => {
    try {
      return fn();
    } catch {
      return {};
    }
  },
  useDerivedValue: fn => {
    try {
      return { value: fn() };
    } catch {
      return { value: 0 };
    }
  },
  // Returns a callable handler: invoking it runs the onScroll worklet with the
  // event. Accepts either the reanimated-shape event (top-level contentOffset)
  // or an RN synthetic ({ nativeEvent }). No UI thread
  // here, so it just calls through synchronously.
  // Like the real hook, an event is routed by its `eventName` suffix
  // (onScroll / onScrollBeginDrag / onScrollEndDrag / onMomentumScrollBegin /
  // onMomentumScrollEnd) to the matching handler; an event without a name
  // reaches onScroll.
  useAnimatedScrollHandler: handlers => {
    const byName =
      typeof handlers === 'function' ? { onScroll: handlers } : handlers;
    const routes = [
      ['onScrollBeginDrag', byName.onBeginDrag],
      ['onScrollEndDrag', byName.onEndDrag],
      ['onMomentumScrollBegin', byName.onMomentumBegin],
      ['onMomentumScrollEnd', byName.onMomentumEnd],
      ['onScroll', byName.onScroll],
    ];
    return event => {
      const payload = event?.nativeEvent ?? event;
      const name = payload?.eventName;
      const route = name
        ? routes.find(([suffix]) => name.endsWith(suffix))
        : routes[routes.length - 1];
      const handler = route?.[1];
      if (handler) handler(payload, {});
    };
  },
  // Fans one event out to every composed handler in order.
  useComposedEventHandler: handlers => event =>
    handlers.forEach(h => h && h(event)),
  // Gesture handler's GestureDetector registers its worklet handlers through
  // this at render. There is no UI thread to route native events through, so
  // it hands the handler back; gesture-handler's jest-utils
  // (`fireGestureHandler`) call the gesture's callbacks directly.
  useEvent: handler => handler,
  // The value settles synchronously (there is no UI thread here), but the
  // completion callback is deferred by the animation's own duration so fake
  // timers can drive it. Components that unmount themselves when an exit
  // animation FINISHES (e.g. a toast) are otherwise untestable — and worse, a dropped
  // callback looks like a passing test while the real component leaks a view.
  withTiming: (toValue, config, callback) => {
    if (typeof callback === 'function') {
      setTimeout(() => callback(true), config?.duration ?? 0);
    }
    return toValue;
  },
  // Pass the inner animation's settled value through rather than 0: a repeating
  // value rests somewhere real, and `-1`/reverse have no meaning without frames.
  withRepeat: (anim, _count, _reverse) => anim,
  // A delay cannot be represented without frames, so only the wrapped
  // animation's settled value survives.
  withDelay: (_delayMs, anim) => anim,
  // Settles wherever the last step of the sequence does. The real overload can
  // take a ReduceMotion as its first argument; nothing here passes one, so the
  // last argument is always the final animation.
  withSequence: (...animations) => animations[animations.length - 1],
  withSpring: toValue => toValue,
  // No frames to coast through: a fling settles at the clamp edge it is heading
  // for (where a real fast fling ends), so a test can tell a fling happened —
  // and, as important, that one did NOT.
  withDecay: config =>
    config?.clamp ? config.clamp[(config.velocity ?? 0) > 0 ? 1 : 0] : 0,
  cancelAnimation: () => {},
  // A ref the component hands to its Animated list, as the real hook's is.
  useAnimatedRef: () => React.useRef(null),
  // Scrolls the list the ref is attached to, as the real worklet does on the
  // UI thread — through the list's own scrollToOffset, which tests can spy on.
  scrollTo: (ref, x, y, animated) => {
    const list = ref?.current;
    if (list?.scrollToOffset) list.scrollToOffset({ offset: x, animated });
    else if (list?.scrollTo) list.scrollTo({ x, y, animated });
  },
  interpolateColor: () => '#000000',
  interpolate: (_value, _inputRange, _outputRange) => 0,
  runOnJS: fn => fn,
  runOnUI: fn => fn,
  // Renders only its children, as the real one does; its props
  // (`skipEntering`) stay readable for tests.
  LayoutAnimationConfig: ({ children }) => children,
  // Layout-transition and entering / exiting builders. The real ones are
  // chainable; there is no layout pass here, so a stub only has to survive the
  // chain. Add any other preset the app uses.
  LinearTransition: builder,
  FadeIn: builder,
  FadeOut: builder,
  FadeInDown: builder,
  FadeOutDown: builder,
  SlideInDown: builder,
  SlideOutDown: builder,
};
