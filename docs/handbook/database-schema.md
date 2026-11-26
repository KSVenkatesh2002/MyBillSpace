# Database Schema & Side-Effects Handbook

This document provides a detailed reference for the PostgreSQL / Supabase database schema used by the My Bill Space Platform, including tables, columns, foreign keys, and API side-effects.

---

## 1. Entity Relationship Overview

```
[organizations] ──1:N──> [organization_statuses]
       │
       ├──1:N──> [organization_fields] ──1:N──> [organization_field_options]
       │
       ├──1:N──> [users] <──1:1── [roles]
       │            │
       │            ├──1:1──> [user_preferences]
       │            └──1:N──> [user_projects]
       │
       └──1:N──> [tasks]
                    ├──1:N──> [task_custom_values]
                    ├──1:N──> [task_doc_links]
                    ├──1:N──> [time_entries]
                    └──1:N──> [status_history]
```

---

## 2. Table Specifications

### 2.1 `roles`
System-wide user permissions roles.
- `id` (UUID, Primary Key): Unique role identifier.
- `code` (VARCHAR(50), Unique): Role code (`superAdmin`, `admin`, `user`).
- `name` (VARCHAR(255)): Human-readable role name.
- `description` (TEXT): Description of permissions.

### 2.2 `organizations`
Top-level multi-tenant organization container.
- `id` (UUID, Primary Key): Organization ID.
- `slug` (VARCHAR(255), Unique): Vanity URL identifier.
- `name` (VARCHAR(255)): Organization name.
- `enabled_fields` (JSONB): Active built-in field toggle flags.

### 2.3 `organization_statuses`
Customizable status workflow terms and color badges per organization.
- `id` (UUID, Primary Key)
- `organization_id` (UUID, Foreign Key -> `organizations.id`)
- `name` (VARCHAR(50)): Internal slug identifier (e.g. `inprocess`, `ready_for_qa`).
- `label` (VARCHAR(255)): Display label (e.g. `In Process`, `Ready for QA`).
- `color` (VARCHAR(50)): CSS/Tailwind badge color code.
- `display_order` (INT): Sorting order.
- `is_default` (BOOLEAN): Default status flag.

### 2.4 `organization_fields` & `organization_field_options`
Dynamic custom metadata fields configured per organization.
- `organization_fields`: `id`, `organization_id`, `name`, `label`, `type`, `default_value`, `is_required`, `display_location`.
- `organization_field_options`: `id`, `field_id` (FK -> `organization_fields.id`), `option_label`, `option_value`, `display_order`.

### 2.5 `users`
Platform user credentials and organization bindings.
- `id` (UUID, Primary Key)
- `name` (VARCHAR(255)): Display name.
- `email` (VARCHAR(255), Unique): Login email.
- `password_hash` (TEXT): Bcrypt hashed password.
- `role_id` (UUID, Foreign Key -> `roles.id`)
- `organization_id` (UUID, Foreign Key -> `organizations.id`)

### 2.6 `user_preferences` & `user_projects`
User-specific workspace preferences and assigned projects.
- `user_preferences`: `user_id` (PK, FK -> `users.id`), `default_project`, `preferences` (JSONB).
- `user_projects`: `id` (PK), `user_id` (FK), `organization_id` (FK), `name`.

### 2.7 `tasks`
Core task work items.
- `id` (UUID, Primary Key)
- `name` (VARCHAR(255)): Task title.
- `nick_name` (VARCHAR(255)): Task nickname or alternate ID.
- `clickup_id` (VARCHAR(255)): External ClickUp task ID/URL.
- `status` (VARCHAR(50)): Current status slug.
- `status_id` (UUID, Foreign Key -> `organization_statuses.id`)
- `work_date` (TIMESTAMP): Date work was scheduled/performed.
- `project` (VARCHAR(255)): Associated project title.
- `user_id` (UUID, Foreign Key -> `users.id`)
- `organization_id` (UUID, Foreign Key -> `organizations.id`)
- `allocated_hours` (NUMERIC(10,2)): Estimated/budgeted hours.
- `billed_hours` (NUMERIC(10,2)): Invoiced/billable hours.
- `actual_hours` (NUMERIC(10,2)): Actual logged developer time.

### 2.8 `task_custom_values` & `task_doc_links`
Dynamic key-value field data and attached external documentation links.
- `task_custom_values`: `id`, `task_id` (FK -> `tasks.id`), `field_name`, `field_value`.
- `task_doc_links`: `id`, `task_id` (FK -> `tasks.id`), `label`, `url`.

### 2.9 `time_entries`
Granular daily time logs attached to tasks.
- `id` (UUID, Primary Key)
- `task_id` (UUID, Foreign Key -> `tasks.id`)
- `date` (TIMESTAMP): Date work was completed.
- `allocated_hours` (NUMERIC(10,2))
- `billed_hours` (NUMERIC(10,2))
- `actual_hours` (NUMERIC(10,2))
- `note` (TEXT): Work notes/description.
- `logged_by` (VARCHAR(255)): User email/name who logged the entry.

### 2.10 `status_history` & `settings`
- `status_history`: `id`, `task_id` (FK), `status`, `changed_by`, `timestamp`. Audits workflow state transitions.
- `settings`: `key` (PK), `value` (JSONB), `updated_at`. System configuration settings.

---

## 3. Database Side-Effects by API Action

| API Action | Target Table(s) | Operation | Side-Effect Description |
|---|---|---|---|
| `POST /api/auth/register` | `organizations`, `users`, `user_preferences` | `INSERT` | Creates organization, user account with hashed password, and default user preferences. |
| `POST /api/tasks` | `tasks`, `time_entries`, `task_custom_values`, `status_history` | `INSERT` | Creates task, instantiates initial `time_entries` log record, inserts custom field values, and records initial `status_history` entry. |
| `POST /api/tasks/[id]` (`addTimeEntry`/`updateTimeEntry`) | `time_entries`, `tasks` | `INSERT`/`UPDATE` | Adds or updates child `time_entries` records and recalculates parent task billing totals (`allocated_hours`, `billed_hours`, `actual_hours`). |
| `POST /api/tasks/[id]` (`deleteTimeEntry`) | `time_entries`, `tasks` | `DELETE`/`UPDATE` | Removes specific time entry log and recalculates parent task billing totals. |
| `PATCH /api/tasks/[id]` | `tasks`, `time_entries`, `task_custom_values`, `status_history` | `UPDATE` | Modifies task fields/estimates, updates single child time entry if present, upserts custom metadata, and appends to `status_history`. |
| `DELETE /api/tasks/[id]` | `tasks`, `time_entries`, `task_custom_values`, `task_doc_links`, `status_history` | `DELETE` | Removes task row and cascades deletion of all associated child entries. |
