# LoadSmart Admin

LoadSmart Admin is a Next.js App Router project using Tailwind CSS, shadcn/Radix UI primitives, ESLint, Prettier, Husky, and Redux Toolkit for shared client state.

## Getting Started

Install dependencies and run the local server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in the browser.

Useful checks:

```bash
npm run format
npm run lint
npx tsc --noEmit --incremental false
npm run build
```

## Redux Toolkit Setup

Redux Toolkit is configured under `src/store` and is available across the app through `StoreProvider` in `src/app/layout.tsx`.

```txt
src/store/
├── api/
│   └── baseApi.ts
├── slices/
│   ├── authSlice.ts
│   └── uiSlice.ts
├── hooks.ts
├── index.ts
└── provider.tsx
```

### Store Files

- `src/store/index.ts` creates the Redux store with `configureStore`.
- `src/store/provider.tsx` is a client component that wraps the app with React Redux `Provider`.
- `src/store/hooks.ts` exports typed hooks and should be used instead of raw `useDispatch` and `useSelector`.
- `src/store/slices/*` contains feature slices for shared client state.
- `src/store/api/baseApi.ts` contains the shared RTK Query base API for future API endpoints.

## How To Use Redux State

Use Redux only for state shared across multiple components, layouts, or routes. Keep local component state inside the component when it is not reused elsewhere.

Good Redux candidates:

- Auth/session state
- Logged-in user details
- Global UI state such as sidebar visibility
- Shared filters, selected role, or selected workspace when used across screens
- API cache if using RTK Query

Keep these local:

- Form field state
- Modal or drawer state used by one component only
- Hover/focus state
- Temporary animation state

## Typed Hooks

Always import Redux hooks from `src/store/hooks.ts`:

```tsx
'use client';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleSidebar } from '@/store/slices/uiSlice';

export function SidebarToggle() {
  const dispatch = useAppDispatch();
  const isSidebarOpen = useAppSelector((state) => state.ui.isSidebarOpen);

  return (
    <button type="button" onClick={() => dispatch(toggleSidebar())}>
      {isSidebarOpen ? 'Close' : 'Open'}
    </button>
  );
}
```

Do not import directly from `react-redux` in feature components unless there is a specific reason.

## Creating A New Slice

Create feature slices inside `src/store/slices`.

```ts
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type ExampleState = {
  selectedId: string | null;
};

const initialState: ExampleState = {
  selectedId: null,
};

const exampleSlice = createSlice({
  name: 'example',
  initialState,
  reducers: {
    setSelectedId: (state, action: PayloadAction<string | null>) => {
      state.selectedId = action.payload;
    },
  },
});

export const { setSelectedId } = exampleSlice.actions;
export default exampleSlice.reducer;
```

Then register the reducer in `src/store/index.ts`:

```ts
import exampleReducer from '@/store/slices/exampleSlice';

export const makeStore = () =>
  configureStore({
    reducer: {
      example: exampleReducer,
    },
  });
```

## Auth Slice

`src/store/slices/authSlice.ts` provides:

- `setSession`
- `clearSession`
- `state.auth.user`
- `state.auth.accessToken`
- `state.auth.isAuthenticated`

Example:

```tsx
'use client';

import { useAppDispatch } from '@/store/hooks';
import { clearSession } from '@/store/slices/authSlice';

export function LogoutButton() {
  const dispatch = useAppDispatch();

  return (
    <button type="button" onClick={() => dispatch(clearSession())}>
      Logout
    </button>
  );
}
```

## RTK Query Setup

The shared API base is configured in `src/store/api/baseApi.ts`.

Configured RTK Query tags:

| Tag                 | Use for                                                                  |
| ------------------- | ------------------------------------------------------------------------ |
| `Auth`              | Login, logout, OTP, session, and auth-token related endpoints            |
| `User`              | Current user, profile, role, and employee/user records                   |
| `Organisation`      | Customer organisation, billing, and organisation-level data              |
| `VerificationQueue` | Verification queue lists, reviews, status changes, and KYC workflow data |
| `LoadConsole`       | Load console boards, loads, legs, lifecycle, and provider data           |

Use `providesTags` on query endpoints that read cacheable data, and `invalidatesTags` on mutation endpoints that change related data. Keep tag usage domain-specific so mutations refresh only the affected screens.

Set the API base URL with:

```bash
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
```

Create endpoint files by injecting into `baseApi`:

```ts
import { baseApi } from '@/store/api/baseApi';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    loginWithPassword: builder.mutation<
      { accessToken: string },
      { phoneNumber: string; password: string }
    >({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const { useLoginWithPasswordMutation } = authApi;
```

Place endpoint files near the domain they belong to, for example:

```txt
src/store/api/authApi.ts
src/store/api/verificationQueueApi.ts
src/store/api/loadConsoleApi.ts
```

## Development Rules

- Use `useAppDispatch` and `useAppSelector` for Redux access.
- Keep shared Redux state small and intentional.
- Do not move every `useState` into Redux.
- Add new shared reducers to `src/store/index.ts`.
- Prefer RTK Query endpoint injection through `baseApi` for API cache/state.
- Keep slice names domain-focused, for example `auth`, `ui`, `verificationQueue`.
- Keep API response/request types close to the API endpoint or shared in `src/types` when reused.
- Run format, lint, and TypeScript checks before handing off changes.
