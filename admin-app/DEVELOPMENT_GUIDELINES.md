# Development Guidelines

This document defines the project setup, coding practices, and validation rules that future development must follow.

## Project Baseline

This project is a Next.js App Router application using:

- Next.js 16

- React 19

- TypeScript

- Tailwind CSS v3

- shadcn/ui foundation

- ESLint flat config

- Prettier

- Husky

- lint-staged

- `@/*` source alias

All new development should follow this setup instead of introducing alternate tooling or duplicate patterns.

## Required Commands

Use npm for this project.

```bash

npm install

npm run dev

npm run format

npm run lint

npx tsc --noEmit

npm run build

```

Before committing code, these commands should pass:

```bash

npm run format

npm run lint

npx tsc --noEmit

npm run build

```

For automatic fixes:

```bash

npm run fix

```

## Code Style

Follow the repository Prettier config:

- Semicolons: enabled

- Quotes: single quotes

- Tab width: 2 spaces

- Trailing commas: ES5

- Print width: 80

Do not manually format code in a conflicting style. Run Prettier instead.

## ESLint Rules

ESLint is configured through `eslint.config.mjs` using:

- `eslint-config-next/core-web-vitals`

- `eslint-config-next/typescript`

- `eslint-config-prettier`

Do not add a separate linting system. If ESLint rules need to change, update the flat config intentionally and keep Prettier compatibility.

Use these scripts:

```bash

npm run lint

npm run lint:fix

```

## TypeScript Practices

TypeScript must remain strict.

Use:

- explicit types where they improve readability or public API clarity

- inferred types for obvious local values

- `type` imports where possible

- `@/*` imports for source files instead of long relative paths

Avoid:

- `any` unless there is a clear integration boundary and no safer type is practical

- suppressing TypeScript errors without a specific reason

- duplicating shared types across files

Run this before considering TypeScript work complete:

```bash

npx tsc --noEmit

```

## Import Alias

The project alias is:

```ts

@/* -> ./src/*

```

Prefer:

```ts
import { cn } from '@/lib/utils';
```

Avoid deep relative imports when importing across feature or shared folders:

```ts
import { cn } from '../../../lib/utils';
```

## Tailwind CSS Rules

Tailwind is configured in `tailwind.config.ts`.

Use the existing theme tokens:

- `background`

- `foreground`

- `card`

- `popover`

- `primary`

- `secondary`

- `muted`

- `accent`

- `destructive`

- `border`

- `input`

- `ring`

Prefer token-based classes:

```tsx

<div className="bg-background text-foreground" />

<button className="bg-primary text-primary-foreground" />

```

Avoid hardcoded one-off colors when a theme token exists:

```tsx
<div className="bg-blue-600 text-white" />
```

Use Tailwind utilities for styling. Add CSS to `globals.css` only for global base styles, CSS variables, and truly shared global behavior.

## shadcn/ui Practices

The project has shadcn/ui foundation configured through:

- `components.json`

- `src/lib/utils.ts`

- Tailwind theme tokens

- CSS variables in `src/app/globals.css`

Use shadcn conventions for UI components:

- generated or shared UI components go in `src/components/ui`

- shared utility functions go in `src/lib`

- use `cn()` from `@/lib/utils` for conditional class names

- use `lucide-react` for icons

When adding shadcn components, keep generated component structure consistent with `components.json`.

## React And Next.js Practices

Use the App Router under `src/app`.

Prefer Server Components by default. Add `'use client'` only when a component needs:

- browser-only APIs

- local state

- event handlers

- effects

- client-side libraries

Keep route-level files focused:

- `page.tsx` for route content

- `layout.tsx` for shared route layout

- colocated loading/error files when needed

Move reusable UI into `src/components`.

Move reusable non-UI logic into `src/lib`.

## Component Guidelines

Components should be:

- small enough to read without jumping through many files

- named clearly by domain or UI role

- typed with explicit props for exported components

- composed from shadcn/ui and Tailwind tokens where practical

Use `cn()` for class merging:

```tsx
import { cn } from '@/lib/utils';

type ExampleProps = {
  className?: string;
};

export function Example({ className }: ExampleProps) {
  return <div className={cn('rounded-md border bg-card', className)} />;
}
```

## Husky And lint-staged

Husky runs `lint-staged` on pre-commit.

Current staged-file behavior:

- JS/TS/React files: Prettier write, then ESLint fix

- JSON/CSS/MD files: Prettier write

Do not bypass the hook for normal development. If a commit must bypass hooks for an exceptional reason, run the validation commands manually first.

## Build Notes

The build script is:

```bash

npm run build

```

Internally it runs:

```bash

next build --webpack

```

This project uses Webpack explicitly for production builds because the local Next/Turbopack path can require internal port behavior that is restricted in some environments.

`next.config.ts` also sets:

```ts
experimental: {
  useTypeScriptCli: false;
}
```

Keep this setting unless the build environment is changed and the full validation suite still passes.

## Dependency Rules

Before adding a dependency, check whether the existing stack already covers the need.

Preferred existing tools:

- UI components: shadcn/ui conventions

- Icons: `lucide-react`

- Styling: Tailwind CSS

- Class merging: `cn()` from `@/lib/utils`

- Formatting: Prettier

- Linting: ESLint

## Completion Checklist

A development task is complete only when:

- implementation follows the existing folder and tooling conventions

- formatting passes

- linting passes

- TypeScript passes

- production build passes

- new reusable UI follows shadcn/Tailwind conventions

- no unrelated files are changed

Validation commands:

```bash

npm run format

npm run lint

npx tsc --noEmit

npm run build

```
