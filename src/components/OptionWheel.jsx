import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

const DEFAULT_ITEMS = [
  'Ambient',
  'House',
  'Techno',
  'Jazz',
  'Lo-Fi',
  'Synthwave',
  'Trance',
  'Funk',
  'Disco',
  'Hip-Hop',
  'Chillwave',
  'Drum & Bass',
];

function OptionWheel({
  items = DEFAULT_ITEMS,
  defaultSelected = 0,

  onChange,

  textColor = '#a6a6a6',
  activeColor = '#ffffff',

  side = 'left',

  fontSize = 3,
  spacing = 1.4,

  curve = 1,
  tilt = 6,

  blur = 2,
  fade = 0.25,
  minOpacity = 0.05,

  smoothing = 200,

  inset = 80,

  loop = false,
  draggable = true,

  soundUrl = '',
  soundVolume = 0.5,

  className = '',
}) {
  const rootRef = useRef(null);
  const itemRefs = useRef([]);

  const positionRef = useRef(defaultSelected);
  const targetRef = useRef(defaultSelected);

  const animationRef = useRef(null);
  const lastFrameRef = useRef(0);

  const selectedRef = useRef(defaultSelected);

  const dragRef = useRef(null);
  const dragMovedRef = useRef(false);

  const wheelTimerRef = useRef(null);

  const audioRef = useRef(null);
  const audioUrlRef = useRef('');
  const lastTickRef = useRef(0);

  const onChangeRef = useRef(onChange);

  const [selectedIndex, setSelectedIndex] =
    useState(defaultSelected);

  const [isDragging, setIsDragging] =
    useState(false);

  const configRef = useRef({
    count: items.length,
    items,
    rowHeight: 1,
    curve,
    tilt,
    blur,
    fade,
    minOpacity,
    side,
    loop,
    smoothing,
    draggable,
    soundUrl,
    soundVolume,
  });

  onChangeRef.current = onChange;

  /*
   * Keep all frequently-used configuration
   * inside one mutable object.
   */
  configRef.current = {
    count: items.length,
    items,
    rowHeight: configRef.current.rowHeight,
    curve,
    tilt,
    blur,
    fade,
    minOpacity,
    side,
    loop,
    smoothing,
    draggable,
    soundUrl,
    soundVolume,
  };

  /*
   * Calculate the physical row height.
   *
   * We use the root font size so:
   * fontSize = 3
   * spacing = 1.4
   *
   * means:
   *
   * 3rem × 1.4
   */
  const updateRowHeight = useCallback(() => {
    if (!rootRef.current) return;

    const rootFontSize =
      parseFloat(
        getComputedStyle(document.documentElement).fontSize
      ) || 16;

    configRef.current.rowHeight = Math.max(
      fontSize * spacing * rootFontSize,
      1
    );
  }, [fontSize, spacing]);

  /*
   * ResizeObserver makes the component react to
   * changes in its environment.
   */
  useEffect(() => {
    updateRowHeight();

    if (!rootRef.current) return;

    const observer = new ResizeObserver(updateRowHeight);

    observer.observe(rootRef.current);

    return () => observer.disconnect();
  }, [updateRowHeight]);

  /*
   * Play selection tick.
   */
  const playTick = useCallback(() => {
    const {
      soundUrl,
      soundVolume,
    } = configRef.current;

    if (!soundUrl) return;

    const now = performance.now();

    if (now - lastTickRef.current < 70) {
      return;
    }

    lastTickRef.current = now;

    if (
      !audioRef.current ||
      audioUrlRef.current !== soundUrl
    ) {
      audioRef.current = new Audio(soundUrl);
      audioRef.current.preload = 'auto';

      audioUrlRef.current = soundUrl;
    }

    const audio = audioRef.current;

    audio.volume = Math.min(
      Math.max(soundVolume, 0),
      1
    );

    audio.currentTime = 0;

    audio.play()?.catch(() => {});
  }, []);

  /*
   * Render one animation frame.
   */
  const runFrame = useCallback((now) => {
    const config = configRef.current;

    const dt = Math.min(
      (now - lastFrameRef.current) / 1000,
      0.05
    );

    lastFrameRef.current = now;

    const tau =
      Math.max(config.smoothing, 1) / 1000;

    const smoothingFactor =
      1 - Math.exp(-dt / tau);

    const current = positionRef.current;
    const target = targetRef.current;

    let next =
      current +
      (target - current) *
        smoothingFactor;

    const settled =
      Math.abs(target - next) < 0.001;

    if (settled) {
      next = target;
    }

    positionRef.current = next;

    const {
      count,
      rowHeight,
      curve,
      tilt,
      blur,
      fade,
      minOpacity,
      side,
      loop,
    } = config;

    const mirror =
      side === 'right' ? -1 : 1;

    const tiltRad =
      (tilt * Math.PI) / 180;

    const radius =
      tiltRad > 0.0005
        ? rowHeight / tiltRad
        : 0;

    for (let index = 0; index < count; index++) {
      const element =
        itemRefs.current[index];

      if (!element) continue;

      let distance =
        index - next;

      /*
       * Convert the list into a circular
       * coordinate system.
       */
      if (loop && count > 1) {
        distance =
          ((distance % count) + count) %
          count;

        if (distance > count / 2) {
          distance -= count;
        }
      }

      const absoluteDistance =
        Math.abs(distance);

      let x = 0;
      let y = distance * rowHeight;
      let rotation = 0;

      if (radius > 0) {
        const angle = Math.max(
          -Math.PI / 2,
          Math.min(
            Math.PI / 2,
            distance * tiltRad
          )
        );

        y = radius * Math.sin(angle);

        x =
          -mirror *
          radius *
          (1 - Math.cos(angle)) *
          curve;

        rotation =
          (mirror * angle * 180) /
          Math.PI;
      }

      element.style.transform = `
        translate(
          ${x.toFixed(2)}px,
          calc(${y.toFixed(2)}px - 50%)
        )
        rotate(${rotation.toFixed(3)}deg)
      `;

      element.style.opacity = String(
        Math.max(
          minOpacity,
          1 - absoluteDistance * fade
        )
      );

      element.style.filter =
        blur > 0
          ? `blur(${(
              absoluteDistance * blur
            ).toFixed(2)}px)`
          : 'none';

      /*
       * 0 = inactive
       * 1 = active
       */
      element.style.setProperty(
        '--ow-progress',
        Math.max(
          0,
          1 - Math.min(absoluteDistance, 1)
        ).toFixed(4)
      );
    }

    if (!settled) {
      animationRef.current =
        requestAnimationFrame(runFrame);
    } else {
      animationRef.current = null;
    }
  }, []);

  /*
   * Start / restart animation.
   */
  const startAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(
        animationRef.current
      );
    }

    lastFrameRef.current =
      performance.now();

    animationRef.current =
      requestAnimationFrame(runFrame);
  }, [runFrame]);

  /*
   * Change target position.
   */
  const applyTarget = useCallback(
    (value, snap = false) => {
      const config = configRef.current;

      if (!config.count) return;

      let nextValue = value;

      if (!config.loop) {
        nextValue = Math.min(
          Math.max(nextValue, 0),
          config.count - 1
        );
      }

      if (snap) {
        nextValue = Math.round(nextValue);
      }

      targetRef.current = nextValue;

      const index =
        ((Math.round(nextValue) %
          config.count) +
          config.count) %
        config.count;

      if (
        index !== selectedRef.current
      ) {
        selectedRef.current = index;

        setSelectedIndex(index);

        onChangeRef.current?.(
          index,
          config.items[index]
        );

        playTick();
      }

      startAnimation();
    },
    [playTick, startAnimation]
  );

  /*
   * Mouse wheel / trackpad.
   */
  useEffect(() => {
    const element = rootRef.current;

    if (!element) return;

    const handleWheel = (event) => {
      event.preventDefault();

      const config = configRef.current;

      if (!config.count) return;

      const delta =
        event.deltaMode === 1
          ? event.deltaY * 24
          : event.deltaY;

      const step = Math.max(
        -1,
        Math.min(
          1,
          delta / config.rowHeight
        )
      );

      applyTarget(
        targetRef.current + step,
        false
      );

      if (wheelTimerRef.current) {
        clearTimeout(
          wheelTimerRef.current
        );
      }

      wheelTimerRef.current =
        setTimeout(() => {
          applyTarget(
            targetRef.current,
            true
          );
        }, 140);
    };

    element.addEventListener(
      'wheel',
      handleWheel,
      { passive: false }
    );

    return () => {
      element.removeEventListener(
        'wheel',
        handleWheel
      );

      if (wheelTimerRef.current) {
        clearTimeout(
          wheelTimerRef.current
        );
      }
    };
  }, [applyTarget]);

  /*
   * Pointer down.
   */
  const handlePointerDown = useCallback(
    (event) => {
      if (!configRef.current.draggable) {
        return;
      }

      dragRef.current = {
        y: event.clientY,
        start: targetRef.current,
        pointerId: event.pointerId,
      };

      dragMovedRef.current = false;

      setIsDragging(true);
    },
    []
  );

  /*
   * Pointer movement.
   */
  const handlePointerMove = useCallback(
    (event) => {
      const drag = dragRef.current;

      if (!drag) return;

      const dy =
        event.clientY - drag.y;

      if (
        !dragMovedRef.current &&
        Math.abs(dy) > 4
      ) {
        dragMovedRef.current = true;

        rootRef.current?.setPointerCapture(
          drag.pointerId
        );
      }

      if (!dragMovedRef.current) {
        return;
      }

      applyTarget(
        drag.start -
          dy /
            configRef.current.rowHeight,
        false
      );
    },
    [applyTarget]
  );

  /*
   * Pointer release.
   */
  const handlePointerEnd = useCallback(() => {
    if (!dragRef.current) {
      return;
    }

    dragRef.current = null;

    setIsDragging(false);

    if (dragMovedRef.current) {
      applyTarget(
        targetRef.current,
        true
      );
    }
  }, [applyTarget]);

  /*
   * Clicking an option.
   */
  const handleItemClick = useCallback(
    (index) => {
      if (dragMovedRef.current) {
        return;
      }

      const config = configRef.current;

      if (!config.count) return;

      const current =
        targetRef.current;

      const currentIndex =
        ((current % config.count) +
          config.count) %
        config.count;

      let distance =
        index - currentIndex;

      /*
       * With looping enabled, select the
       * shortest direction around the wheel.
       */
      if (
        config.loop &&
        config.count > 1
      ) {
        if (
          distance >
          config.count / 2
        ) {
          distance -= config.count;
        } else if (
          distance <
          -config.count / 2
        ) {
          distance += config.count;
        }
      }

      applyTarget(
        current + distance,
        true
      );
    },
    [applyTarget]
  );

  /*
   * Keyboard navigation.
   */
  const handleKeyDown = useCallback(
    (event) => {
      let delta = null;

      if (
        event.key === 'ArrowUp' ||
        event.key === 'ArrowLeft'
      ) {
        delta = -1;
      }

      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowRight'
      ) {
        delta = 1;
      }

      if (delta === null) return;

      event.preventDefault();

      applyTarget(
        Math.round(
          targetRef.current
        ) + delta,
        true
      );
    },
    [applyTarget]
  );

  /*
   * Re-apply configuration when props change.
   */
  useEffect(() => {
    if (!items.length) return;

    const safeIndex = loop
      ? defaultSelected
      : Math.min(
          Math.max(defaultSelected, 0),
          items.length - 1
        );

    targetRef.current = safeIndex;

    selectedRef.current = safeIndex;

    setSelectedIndex(safeIndex);

    updateRowHeight();

    startAnimation();
  }, [
    items,
    defaultSelected,
    fontSize,
    spacing,
    curve,
    tilt,
    blur,
    fade,
    minOpacity,
    side,
    loop,
    smoothing,
    updateRowHeight,
    startAnimation,
  ]);

  /*
   * Cleanup.
   */
  useEffect(() => {
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(
          animationRef.current
        );
      }

      if (wheelTimerRef.current) {
        clearTimeout(
          wheelTimerRef.current
        );
      }

      audioRef.current?.pause();
    };
  }, []);

  /*
   * Empty state.
   */
  if (!items.length) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      role="listbox"
      tabIndex={0}
      aria-label="Option wheel"
      className={[
        'relative h-full w-full overflow-hidden',
        'select-none touch-none outline-none',
        isDragging
          ? 'cursor-grabbing'
          : 'cursor-grab',
        side === 'right'
          ? 'option-wheel--right'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        '--ow-text-color': textColor,
        '--ow-active-color': activeColor,
        '--ow-font-size': `${fontSize}rem`,
        '--ow-inset': `${inset}px`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
    >
      {items.map((label, index) => (
        <div
          key={`${label}-${index}`}
          ref={(element) => {
            itemRefs.current[index] =
              element;
          }}
          role="option"
          aria-selected={
            selectedIndex === index
          }
          onClick={() =>
            handleItemClick(index)
          }
          className={[
            'absolute top-1/2',
            'whitespace-nowrap',
            'origin-left',
            'font-extralight',
            'leading-none',
            'transition-none',
            'will-change-transform',
            'cursor-pointer',

            selectedIndex === index
              ? 'font-medium'
              : '',

            side === 'right'
              ? 'right-[var(--ow-inset)] origin-right'
              : 'left-[var(--ow-inset)]',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            fontSize:
              'var(--ow-font-size)',

            color: `color-mix(
              in srgb,
              var(--ow-active-color)
                calc(var(--ow-progress, 0) * 100%),
              var(--ow-text-color)
            )`,
          }}
        >
          {label}
        </div>
      ))}
    </div>
  );
}

export default OptionWheel;