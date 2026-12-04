# Koupreng V9.0 — Admin Shell & Navigation

## Information Architecture (`adminNavigation.js`)
Sidebar routes are organized into four operational domains:
- **Overview**: `Dashboard` (`/dashboard`)
- **Business**: `Customers` (`/users`), `Events & Invitations` (`/invitations`), `Payments` (`/payments`), `Subscriptions & Plans` (`/packages`), `Reports & Analytics` (`/reports`)
- **Creative**: `Template Catalog` (`/templates`), `Creative Studio` (`/templates/new`)
- **Platform**: `Notifications` (`/notifications`), `Operations` (`/operations`), `Support` (`/support`), `Security & Audit Logs` (`/system-logs`), plus DEV-only `API Monitor` (`/dev/api-monitor`).

## Chrome & Ergonomics Updates
- **Single Studio Entry in Sidebar (`AdminSidebar.jsx`)**: Removed the duplicate `/templates/new` button from the sidebar footer so `Creative Studio` appears once inside the `Creative` navigation group.
- **Global Keyboard Shortcuts (`AdminLayout.jsx`)**: Added `Alt+T` keyboard shortcut to toggle Light Porcelain / Dark Obsidian theme globally while ignoring key events originating inside form controls (`input`, `textarea`, `select`, `[contenteditable]`).
- **Command Palette Report Deep-Links (`CommandPalette.jsx`)**: Extended `Ctrl/Cmd+K` jump targets with direct links into Report Center modules (`payments`, `reconciliation`, `engagement`, `templates`).
- **Verification**: `AdminLayout.test.jsx` (`5/5` tests passing) confirms all `13` primary/DEV links render cleanly with updated V9.0 labels.
