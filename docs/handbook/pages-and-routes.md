# Pages & Routes Manual

This document provides an exhaustive, route-by-route reference for all client-side pages and server routes in the My Bill Space Platform.

---

## 1. Public Routes

### 1.1 Portal / Landing (`/`)
- **Route Path**: `src/app/page.js`
- **Access Level**: Public / Auto-redirect for authenticated users.
- **Description**: Landing page introducing the platform features.
- **State & Data Fetching**: Checks session token from cookies/Redux. If authenticated, redirects to `/[orgId]/[userId]`.
- **Interactive Elements**:
  - **"Get Started" Button**: Navigates to `/register`.
  - **"Sign In" Button**: Navigates to `/login`.

### 1.2 Authentication (`/login`, `/register`, `@authModal`)
- **Route Paths**: `src/app/login/page.js`, `src/app/register/page.js`, `src/app/@authModal/[...catchAll]/page.js`
- **Access Level**: Public.
- **Interception Slot**: Uses Next.js parallel route `@authModal` with catch-all fallback to prevent 404s on hard refreshes.
- **Interactive Elements & Form Actions**:
  - **Login Form**: Submits `POST /api/auth/login`. Sets HTTP-only auth cookie and redirects user to `/[orgId]/[userId]`.
  - **Register Form**: Submits `POST /api/auth/register`. Creates user account in `users` table and initializes default organization settings.

### 1.3 Public Information & Compliance Pages (`/about`, `/contact`, `/privacy`, `/terms`)
- **Route Paths**:
  - `src/app/about/page.js` - Company mission, product overview, and architecture principles.
  - `src/app/contact/page.js` - Contact form submitting inquiries (`POST /api/contact`).
  - `src/app/privacy/page.js` - Privacy policy & data handling disclosures.
  - `src/app/terms/page.js` - Terms of service & usage guidelines.
- **Access Level**: Public.

### 1.4 Sitemap & Search Index (`/sitemap`, `/sitemap.xml`)
- **Route Paths**: `src/app/sitemap/page.js`, `src/app/sitemap.xml/route.js`
- **Access Level**: Public.
- **Description**: Generates XML sitemap dynamic index and user-facing sitemap tree for SEO indexation.

---

## 2. Authenticated Organization Routes (`/[orgId]/[userId]/...`)

### 2.1 Main Task Dashboard (`src/app/[orgId]/[userId]/page.js`)
- **Route Path**: `/[orgId]/[userId]`
- **Access Level**: Authenticated users belonging to `orgId`.
- **State Integration**: Uses `useTasksQuery` hook (TanStack React Query) for automatic caching, background revalidation, and state synchronization.
- **Page Layout & Components**:
  - **Header**: Org title, user menu, navigation links.
  - **Sidebar**: Fixed navigation sidebar with nested handbook links.
  - **MetricsBar**: Real-time calculated summary cards (Total Tasks, Total Estimated Hours, Total Logged Hours, Hour Variance).
  - **FilterControls**: Search input, project filter, status dropdown, date range picker.
  - **Task Views**: Switchable between List View (`TaskListView`), Grid View (`TaskCards`), and Table View (`TaskTable`).
  - **"Create Task" Button**: Floating action button opening `TaskFormModal`.

### 2.2 Time & Variance Reports (`src/app/[orgId]/[userId]/reports/page.js`)
- **Route Path**: `/[orgId]/[userId]/reports`
- **Access Level**: Authenticated users.
- **State Integration**: Migrated to TanStack Query via `useQuery` targeting `GET /api/reports?orgId=...`.
- **Page Layout & Interactive Features**:
  - **Date Filter Bar**: Week, Month, and Custom Date Range pickers.
  - **Team Member Summary Table**: Displays total hours logged per user vs allocated budget.
  - **Project Variance Breakdown**: Displays estimated vs actual logged hours per project, highlighting over-budget projects.
  - **Copy Report Button**: Generates text-formatted client billing summary.

### 2.3 Organization Projects Management (`src/app/[orgId]/[userId]/projects/page.js`)
- **Route Path**: `/[orgId]/[userId]/projects`
- **Access Level**: Authenticated users.
- **Features**: Workspace project directory, task count rollups per project, project creation modal, project status toggles (`POST /api/projects`).

### 2.4 Single Task Detail View (`src/app/[orgId]/[userId]/[taskId]/page.js`)
- **Route Path**: `/[orgId]/[userId]/[taskId]`
- **Access Level**: Authenticated users.
- **Features**: Deep-link task inspector, full time entry log history timeline, ClickUp link launch, status audit history trail.

### 2.5 Standalone Task Creation (`src/app/[orgId]/[userId]/task-create/page.js`, `/task-create`)
- **Route Paths**: `src/app/[orgId]/[userId]/task-create/page.js`, `src/app/task-create/page.js`
- **Access Level**: Authenticated users.
- **Features**: Direct full-page form for creating tasks outside modal overlay.

### 2.6 Intercepted Task Modals (`@taskModal/(..)task-create`, `@taskModal/(..)[taskId]`)
- **Route Paths**:
  - `src/app/[orgId]/[userId]/@taskModal/(..)task-create/page.js`
  - `src/app/[orgId]/[userId]/@taskModal/(..)[taskId]/page.js`
- **Access Level**: Authenticated users.
- **Features**: Next.js parallel route interception displaying modal overlays over the main dashboard without hard route navigation.

### 2.7 User Profile & Settings (`src/app/[orgId]/[userId]/profile/page.js`)
- **Route Path**: `/[orgId]/[userId]/profile`
- **Features**: User profile management, password updates (`PUT /api/auth/profile`), and account deletion (`DELETE /api/auth/profile`).

---

## 3. Administration & System Routes

### 3.1 SuperAdmin Dashboard (`src/app/superadmin/page.js`)
- **Route Path**: `/superadmin`
- **Access Level**: Restricted to `superadmin` role.
- **State Integration**: Uses TanStack Query for organization list fetching (`GET /api/super/organizations`).
- **Features**: Multi-tenant organization provisioner, global status workflow builder, audit trail viewer.

### 3.2 Documentation System (`src/app/docs/[[...slug]]/page.js`)
- **Route Path**: `/docs/[[...slug]]`
- **Access Level**: Public / Internal reference.
- **Features**: Fixed hierarchical sidebar with sub-item links, markdown rendering with dark-mode typography (`prose prose-invert prose-sm`).
