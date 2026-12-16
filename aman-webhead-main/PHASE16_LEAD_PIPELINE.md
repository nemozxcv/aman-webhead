# Phase 16 — Lead pipeline and follow-up management

## Included
- Lead priority: Low, Normal, High and Urgent.
- Assignment/owner field, follow-up date, next action and up to 10 tags per lead.
- Backward-compatible normalization for existing `data/leads.json` records. Existing leads load with Normal priority, no assignee, no scheduled follow-up, no next action and no tags until edited.
- Complete change history for status, priority, assignment, follow-up planning, tags and internal-note updates.
- Follow-up queue filters for overdue, due today, upcoming and unscheduled leads.
- Priority filtering and search across assignee and tags.
- List view and a six-column pipeline view grouped by current lead status.
- Follow-up and priority fields included in CSV exports.
- CMS overview adds a follow-up queue summary for overdue and due-today items.
- Admin APIs remain protected by the existing signed admin session.

## Follow-up behavior
- Date comparisons and overview counters use the Asia/Kolkata calendar date.
- Overdue, due-today, upcoming and unscheduled views exclude Won, Lost and Archived leads.
- This is an in-app follow-up queue. It does not send scheduled reminder emails or browser push notifications, and it does not run a background scheduler.
- A follow-up is an admin-entered date and next action. The system does not infer a deadline from an inquiry.

## Storage and compatibility
- New fields are stored directly in `data/leads.json`.
- Existing lead files do not require a manual migration. The lead reader provides safe defaults for records created before Phase 16.
- Leads remain separate from content draft/publish backups. Continue backing up `data/leads.json` separately because it contains visitor personal information.

## Installation
Extract this update-only ZIP directly into the root of the existing `amanwebhead-portfolio-v3` project, allowing the included files to overwrite their matching paths. Restart the Next.js development server. No new npm dependencies, environment variables, or setup scripts are required.

## Where to use it
- Lead workspace: `/admin/leads`
- CMS overview: `/admin`

In the lead workspace, choose List view or Pipeline view. Select a lead, set its status/priority/assignee/follow-up date/next action/tags, and save the lead. The follow-up summary cards filter the inbox to overdue, due-today, upcoming or unscheduled records.
