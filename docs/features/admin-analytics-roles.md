# Admin, Analytics & Role-Based UI Architecture

## 1. Overview & System Objectives

The platform provides a secure, role-governed task and productivity management environment with strict multi-tenancy. This architecture establishes:
- Role-specific navigation and experiences for **Normal Users**, **Organization Administrators**, and **Super Administrators**.
- An interactive **Visual Analytics Page** (`/analytics`) providing actionable insights driven by real PostgreSQL data.
- Complete preservation of the existing **Reports Page** (`/reports`) for data export, copy, and markdown summary generation.
- Full recovery and enhancement of the **Super Admin Panel** (`/superadmin`) with multi-tenant organization management and platform-wide analytics.
- Multi-tier server-side authorization preventing unauthorized privilege escalation or cross-tenant data leakage.

---

## 2. Role Hierarchy & Permissions

The platform defines three distinct system roles stored in the PostgreSQL `roles` table:

```
┌─────────────────────────────────────────────────────────────┐
│                 Super Admin (superAdmin)                    │
│    Global administration, tenant workspaces, platform analytics│
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│             Organization Admin (admin)                      │
│   Team management, custom schemas, org analytics & settings │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                 Standard User (user)                        │
│    Personal task management, hours logging, personal analytics│
└─────────────────────────────────────────────────────────────┘
```

### Role Matrix

| Capability / Route | Standard User (`user`) | Organization Admin (`admin`) | Super Admin (`superAdmin`) |
| :--- | :---: | :---: | :---: |
| **Personal Dashboard** (`/[orgId]/[userId]`) | Yes | No (Redirects to Analytics) | No (Redirects to Superadmin) |
| **Personal Task Analytics** | Yes | Optional toggle | No |
| **Organization Analytics** (`/[orgId]/[userId]/analytics`) | No (Own data only) | Yes (Default landing) | Yes |
| **System-Wide Analytics** (`/superadmin/analytics`) | No (403) | No (403) | Yes |
| **Project Management** (`/[orgId]/[userId]/projects`) | Yes | Available via settings | No |
| **Text Reports Generator** (`/[orgId]/[userId]/reports`) | Yes | Yes | No |
| **Profile & Preferences** (`/[orgId]/[userId]/profile`) | Personal bio & preferences | Org custom fields, statuses, team manager | System diagnostics |
| **Tenant Organization Management** (`/superadmin/organizations`) | No (403) | No (403) | Yes |
| **System Diagnostics & Statuses** (`/superadmin/*`) | No (403) | No (403) | Yes |

---

## 3. Role-Based Navigation & UI

### Standard User Navigation
Normal users retain their familiar task dashboard and tools:
- **Dashboard** (`/[orgId]/[userId]`): Kanban cards, interactive table, and task creation board.
- **Projects** (`/[orgId]/[userId]/projects`): Project-specific filtered views.
- **Analytics** (`/[orgId]/[userId]/analytics`): Personal performance, hours variance, and status lifecycle.
- **Reports** (`/[orgId]/[userId]/reports`): Timeline timesheet generator with markdown copy and export.
- **Settings** (`/[orgId]/[userId]/profile`): Personal profile bio, ClickUp token, and personal default preferences.

### Organization Admin Navigation
Organization Admins manage their team workspace and monitor productivity without normal user task board clutter:
- **Analytics** (`/[orgId]/[userId]/analytics`): Organization-level analytics showing capacity, team contribution, and project efficiency.
- **Team & Settings** (`/[orgId]/[userId]/profile`): Organization custom dynamic fields schema, status configuration, project lists, and team members directory.
- **Sidebar Badge**: Displays an `Org Admin • <OrgName>` indicator.
- **Dashboard Filters**: Hidden from main sidebar to eliminate unnecessary single-user filters.
- **Automatic Redirect**: Attempting to visit the raw user dashboard redirect them to `/analytics`.

### Super Admin Navigation
Super Administrators have a dedicated control center decoupled from standard user navigation:
- **Diagnostics & Health** (`/superadmin`): Active database adapter, failover state, global settings.
- **Organizations Directory** (`/superadmin/organizations`): List all registered tenant workspaces and provision new organizations.
- **System Analytics** (`/superadmin/analytics`): Platform-wide workload trends, tenant comparison, and user growth timeline.
- **User Directory** (`/superadmin/users`): System users grouped by tenant organization.
- **Default Statuses** (`/superadmin/statuses`): Drag-and-drop system default status reordering.
- **Bills Ledger** (`/superadmin/bills`): Historical invoice ledger module.

---

## 4. Visual Analytics vs. Existing Reports

### Separate Concepts & Dedicated Routing

1. **Reports Page** (`/[orgId]/[userId]/reports`):
   - **Purpose**: Textual / timesheet reporting and documentation export.
   - **Features**: Task exclusion toggles, formatted markdown summary generator, clipboard copy, and export.
   - **Preservation**: Kept 100% intact and functional without any breaking modifications.

2. **Visual Analytics Page** (`/[orgId]/[userId]/analytics`):
   - **Purpose**: Visual analysis, productivity intelligence, and performance trends.
   - **Design**: Built with rich dark-mode cards, responsive Recharts containers, and dynamic color palettes (`zinc`, `orange`, `emerald`, `sky`, `purple`).
   - **Data Origin**: Fully powered by real PostgreSQL queries via `/api/analytics`. Zero fabricated or placeholder data.

---

## 5. Analytics Calculation Methodology & Data Sources

All analytics metrics are computed server-side in `/api/analytics` using parameterized Knex queries against PostgreSQL:

### 1. Hours Metrics
- **Allocated Hours**: Sum of estimated hours (`allocated_hours` on `tasks` or `time_entries`).
- **Actual Hours**: Sum of real tracked time (`actual_hours` on `tasks` or `time_entries`).
- **Billed Hours**: Sum of invoiceable hours (`billed_hours`).
- **Hours Variance**: Calculated as:
  $$\text{Variance} = \text{Allocated Hours} - \text{Actual Hours}$$
  - A **positive variance** indicates the task was completed under budget (displayed in emerald).
  - A **negative variance** indicates an overrun (displayed in rose).

### 2. Team Capacity & Active Members (Org Admin)
- **Total Members**: Count of all user accounts associated with the organization UUID.
- **Active Members**: Count of unique user IDs who have logged at least one task or time entry within the selected timeframe.

### 3. Task Lifecycle Statuses
- **Completed Tasks**: Tasks with `status = 'completed'` (case-insensitive).
- **In-Progress / Pipeline**: Tasks with `status` in `('inprocess', 'In Progress', 'In Development')`.
- **Other Statuses**: Backlog, Ready for QA, QA Complete, Needs Approval.

### 4. Activity Over Time
- Groups actual hours and task completions by calendar date (`work_date` or `created_at`) to generate smooth area trends without time-zone shifting.

---

## 6. Server-Side Security & Access Control (RBAC)

Authorization is enforced at the network protocol and server API level, not merely through UI visibility toggles:

1. **`/api/analytics`**:
   - Rejects non-superAdmins requesting `scope=system` with `403 Forbidden`.
   - Rejects standard users requesting `scope=org` with `403 Forbidden`.
   - Restricts Organization Admins strictly to their assigned `organization_id`.
2. **`/api/tasks?scope=org`**:
   - Requires authenticated role to be `admin` or `superAdmin`. Normal users requesting `scope=org` receive `403 Forbidden`.
3. **`/api/admin` and `/api/super/*`**:
   - Strictly verifies `user.role === 'superAdmin'`. All other roles receive `403 Forbidden`.
4. **`/api/organization/*`**:
   - Mutating organizational schemas or team members requires `role === 'admin'` or `role === 'superAdmin'`.

---

## 7. Permanent Super Admin Account Setup

The permanent Super Admin account is provisioned directly in PostgreSQL:

- **Name**: Venkatesh
- **Email**: `kotavenkatesh2002@gmail.com`
- **Role**: `superAdmin`
- **Password**: Hashed using `bcryptjs` (salt rounds: 10). *(Note: Plain-text credentials are never committed to repository documentation)*.

### Idempotent Provisioning Procedure
The provisioning script can be executed at any time to verify or restore the Super Admin credentials without duplicating accounts:
```powershell
node scripts/ensure-superadmin.js
```

---

## 8. Verification & Testing Procedures

### Automated Testing
Run the test suite:
```powershell
npm test
```

### Manual Role-Based Test Checklist

#### 1. Standard User Test
- [x] Log in with standard user credentials (`venkatesh@fueint.com`).
- [x] Verify sidebar contains: Dashboard, Projects, Analytics, Reports, Settings.
- [x] Access `/analytics` -> verify personal metrics only (completed tasks, logged hours, variance).
- [x] Attempt accessing `/superadmin` -> verify access restriction banner.
- [x] Attempt requesting `/api/tasks?scope=org` -> verify `403 Forbidden`.

#### 2. Organization Admin Test
- [x] Log in with Organization Admin credentials (`admin@fueint.com`).
- [x] Verify redirect directly to `/analytics`.
- [x] Verify Normal User Dashboard is hidden from sidebar.
- [x] Verify Normal User dashboard filters are hidden from sidebar.
- [x] Access `/analytics` -> verify team capacity, member workload, and project breakdown.
- [x] Access `/profile` -> verify Org Custom Fields, Status Configuration, and Team Manager.
- [x] Attempt accessing `/superadmin` -> verify `403 Forbidden`.

#### 3. Super Admin Test
- [x] Log in with permanent Super Admin account (`kotavenkatesh2002@gmail.com`).
- [x] Verify redirect directly to `/superadmin`.
- [x] Verify normal user navigation (Dashboard, Reports, Projects) is hidden.
- [x] Verify **Organizations Directory** lists all tenants and allows creating new organizations.
- [x] Verify **System Analytics** displays tenant activity comparison and user growth.
- [x] Verify **User Directory** lists all accounts across organizations with registration dates.
- [x] Verify **Database Diagnostics** reports live PostgreSQL adapter health.

#### 4. Responsive Verification
- [x] **Desktop (1280px+)**: Multi-column KPI cards, side-by-side charts, persistent sidebar.
- [x] **Tablet (768px - 1024px)**: 2-column KPI grid, stacked charts, collapsible sidebar drawer.
- [x] **Mobile (375px - 640px)**: 1-column / 2-column compact grid, responsive SVG charts, zero horizontal overflow, swipeable drawer.

---

## 9. Known Limitations & Historical Context

1. **Bills Ledger (`/superadmin/bills`)**:
   - The Bills Ledger was part of the original invoice tracking module before the platform migrated to dynamic task time tracking.
   - To adhere to backward-compatibility guidelines, the Bills Ledger interface and APIs have been preserved and labeled as a **Legacy Module**. No artificial task-to-bill relationships were invented.
2. **Organization Slug Immutability**:
   - Organization vanity slugs (`/[orgId]/...`) are permanently indexed for routing stability and cannot be altered once created.
