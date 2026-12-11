# Framer Motion Animation Guide

This project uses Framer Motion for shared reveal animations. Keep animation
configuration centralized so motion timing, distance, and easing stay consistent
across the application.

## Source Of Truth

All shared animation values live in:

```ts
src / lib / animations.ts;
```

Use `getOrderedRevealMotion(order)` for UI reveal animation.

```tsx
import { motion } from 'framer-motion';
import { getOrderedRevealMotion } from '@/lib/animations';

<motion.div {...getOrderedRevealMotion(0)}>
  <Component />
</motion.div>;
```

Do not hardcode `initial`, `animate`, `transition`, or `exit` values directly in
components when the standard reveal animation is needed.

## Ordered Reveal Behavior

The `order` argument controls how far and how long an element travels:

- Top UI elements use lower order values.
- Lower UI elements use higher order values.
- Motion values are capped inside `src/lib/animations.ts`.

Example:

```tsx
<motion.div {...getOrderedRevealMotion(0)}>
  <TopFilter />
</motion.div>

<motion.div {...getOrderedRevealMotion(2)}>
  <Tabs />
</motion.div>

<motion.div {...getOrderedRevealMotion(4)}>
  <ContentCard />
</motion.div>
```

This keeps higher elements faster and lighter while lower elements appear with
slightly more travel.

## Replaying Animation On Tab Changes

Framer Motion runs `initial` when a motion element mounts. If a component stays
mounted and only receives new props, the animation will not replay.

For shared controls that should replay when role or range changes, key the
motion wrapper by the state that should trigger a remount.

```tsx
<motion.div
  key={`range-${role}-${range.days}-${range.label}`}
  {...getOrderedRevealMotion(0)}
>
  <CommonDateRangeFilter />
</motion.div>
```

For tab content, use `AnimatePresence` with keyed children.

```tsx
import { AnimatePresence, motion } from 'framer-motion';

<AnimatePresence>
  <motion.div
    key={`${role}-${range.days}-${range.label}`}
    {...getOrderedRevealMotion(4)}
  >
    <ActiveTabContent />
  </motion.div>
</AnimatePresence>;
```

## Current Overview Pattern

The main overview flow applies animation in `src/components/overView/OverView.tsx`.

- Date range filter: keyed by role and range.
- Role tabs: keyed by role.
- Active tab content: rendered inside `AnimatePresence`.

Individual overview tab sections can also use `getOrderedRevealMotion()` for
their internal rows/cards when a staggered top-to-bottom reveal is needed.

## Guidelines

- Use `motion.div`, `motion.section`, or `motion.p` only around real UI blocks.
- Prefer `getOrderedRevealMotion(order)` over inline animation objects.
- Use lower order values for elements higher in the UI.
- Use keys when an animation must replay after prop changes.
- Use `AnimatePresence` for tab/page content transitions.
- Keep duration, y-distance, and easing changes inside `src/lib/animations.ts`.
- Do not create one-off animation constants in component files.

## When To Add New Animation Utilities

Add a new helper in `src/lib/animations.ts` only when the behavior is genuinely
different from the standard ordered reveal, such as drawer transitions, modal
transitions, or list item stagger behavior.

Name new helpers by behavior, not by component name.

Good:

```ts
getOrderedRevealMotion();
drawerSlideMotion;
modalScaleMotion;
```

Avoid:

```ts
salesCardAnimation;
overviewThingMotion;
```
