# Recipe: composite UI patterns

Whole-screen compositions built from the vocabulary in
[docs/vocabulary.md](../vocabulary.md) — the pieces of markup people usually
copy out of a component library's docs. Each pattern names the behaviour you
still own: Uniskin is CSS only, so keyboard handling, focus management and
open/close logic stay with you or your headless library. `uniskin add
<component>` prints the single-component starting point.

## App shell — navbar, sidebar and content list

```html
<div style="display: flex; min-height: 100vh">
  <nav class="ui-sidebar" aria-label="App">
    <div class="ui-sidebar-header">
      <a class="ui-navbar-brand" href="/">Acme</a>
    </div>
    <div class="ui-sidebar-group">
      <div class="ui-sidebar-label">Workspace</div>
      <a class="ui-navbar-link" href="/dash" aria-current="page">Dashboard</a>
      <a class="ui-navbar-link" href="/reports">Reports</a>
      <a class="ui-navbar-link" href="/settings">Settings</a>
    </div>
    <div class="ui-sidebar-footer">
      <a class="ui-navbar-link" href="/help">Help</a>
    </div>
  </nav>
  <main class="ui-sidebar-inset">
    <ul class="ui-list ui-outline" style="margin: 1rem">
      <li class="ui-list-item">Quarterly report</li>
      <li class="ui-list-item ui-active" aria-selected="true">Budget draft</li>
      <li class="ui-list-item ui-disabled" aria-disabled="true">Archived plan</li>
    </ul>
  </main>
</div>
```

For a top navbar instead of a sidebar, see `ui-navbar` — and for a collapsed
navigation, the documented `ui-dropdown` + `ui-menu` disclosure inside
`ui-navbar`.

## Settings form — fields, grouped input, toggles

`ui-field` stacks the label, control and help text; `aria-invalid` and
`aria-describedby` are the wiring you keep truthful.

```html
<form class="ui-card ui-lg" style="max-width: 30rem">
  <div class="ui-card-header">Notifications</div>
  <div class="ui-card-body">
    <div class="ui-field">
      <label class="ui-field-label" for="email">Email</label>
      <div class="ui-input-group">
        <span class="ui-input-addon">@</span>
        <input class="ui-input" id="email" type="email"
               aria-describedby="email-hint" />
      </div>
      <p class="ui-field-hint" id="email-hint">We only use it for receipts.</p>
    </div>
    <label class="ui-field" style="margin-top: 1rem">
      <span class="ui-field-label">Weekly digest</span>
      <input class="ui-switch" type="checkbox" role="switch" checked />
    </label>
  </div>
  <div class="ui-card-footer">
    <button class="ui-button ui-primary" type="submit">Save</button>
    <button class="ui-button ui-ghost" type="reset">Cancel</button>
  </div>
</form>
```

## Data table — sortable, selectable, paginated

CSS draws the sort arrow and the selected row; sorting and selection logic
stay with you.

```html
<div class="ui-table-wrap" role="region" aria-label="Invoices" tabindex="0">
  <table class="ui-table ui-soft">
    <caption>Invoices</caption>
    <thead>
      <tr>
        <th scope="col" aria-sort="ascending">Date</th>
        <th scope="col">Amount</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
      <tr aria-selected="true"><td>2026-11-01</td><td>$12</td><td><span class="ui-badge ui-success ui-sm">Paid</span></td></tr>
      <tr><td>2026-11-02</td><td>$18</td><td><span class="ui-badge ui-danger ui-outline ui-sm">Overdue</span></td></tr>
    </tbody>
  </table>
</div>
<nav aria-label="Pagination" style="margin-top: 0.75rem">
  <ul class="ui-pagination">
    <li><button class="ui-pagination-item" disabled>Prev</button></li>
    <li><a class="ui-pagination-item" href="?p=1" aria-current="page">1</a></li>
    <li><a class="ui-pagination-item" href="?p=2">2</a></li>
    <li><a class="ui-pagination-item" href="?p=3">Next</a></li>
  </ul>
</nav>
```

## Dialog and drawer — native `<dialog>`

`<dialog>` gets you focus containment and Escape for free; `data-placement`
docks the same modal to an edge as a drawer.

```html
<dialog class="ui-modal" id="confirm">
  <div class="ui-modal-box">
    <p>Delete this file?</p>
    <form method="dialog">
      <button class="ui-button ui-danger ui-sm">Delete</button>
      <button class="ui-button ui-ghost ui-sm">Cancel</button>
    </form>
  </div>
</dialog>

<!-- drawer: the same two classes, docked -->
<dialog class="ui-modal" data-placement="end" aria-label="Filters">
  <div class="ui-modal-box">…</div>
</dialog>
```

`form method="dialog"` closes on submit with no JS; call `showModal()` to
open. The accessibility notes under `ui-modal` cover what you must add when
the overlay is a `<div>` instead.

## Dropdown menu — `<details>` + menu parts

```html
<details class="ui-dropdown" data-placement="bottom-end">
  <summary class="ui-button ui-outline">Options</summary>
  <div class="ui-menu" role="menu" aria-label="Options">
    <div class="ui-menu-label" role="presentation">File</div>
    <button class="ui-menu-item" role="menuitem">Rename</button>
    <button class="ui-menu-item" role="menuitem" aria-disabled="true">Archive</button>
    <hr class="ui-menu-separator" role="separator">
    <button class="ui-menu-item ui-danger" role="menuitem">Delete</button>
  </div>
</details>
```

`<details>` opens and exposes the state natively; you add the menu keyboard
behaviour (arrow keys, Escape, focus return) — the
[headless-library recipe](../vocabulary.md#recipe-headless-libraries-radix-ui-ark-ui)
shows the same parts driven by Radix.

## Toast region

```html
<div class="ui-toast-region" role="region" aria-label="Notifications">
  <div class="ui-toast ui-success" role="status">
    Saved.
    <button class="ui-button ui-ghost ui-sm" aria-label="Dismiss">×</button>
  </div>
  <div class="ui-toast ui-danger" role="alert">Upload failed.</div>
</div>
```

Insert and remove `ui-toast` elements from your code; the region owns the
corner placement and stacking. `role="status"` announces non-urgent toasts,
`role="alert"` urgent ones.
