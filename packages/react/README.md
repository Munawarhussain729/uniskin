# @uniskin/react

React 18.2 and 19 components that take MUI-style props and render Uniskin `ui-*`
classes, so an app can move off MUI one component at a time. This package is
experimental: it stays on 0.x and is **not** covered by Uniskin's 1.x
stability/release promise — breaking changes may ship in any release.

Needs Tailwind CSS 4.3.3 or later and React 18.2 or later. Every `@import` must come before
`@plugin`:

```css
@import "tailwindcss";
@import "@uniskin/react/layout.css"; /* Grid and Typography */
@import "@uniskin/react/mui-theme.css"; /* only if your MUI theme uses CSS variables */
@plugin "uniskin" { dark: false; }
@source "../node_modules/@uniskin/react/dist";
```

```tsx
import { Button } from "@uniskin/react"; // was: "@mui/material/Button"
```

A shadcn app should use the shadcn skin instead of the MUI theme file:
`@plugin "uniskin" { adapter: "@uniskin/shadcn"; dark: "class"; }`.

**Included:** Grid (MUI v5 `item xs md`), Box, Typography, Paper, Avatar,
RadioGroup, InputAdornment, Tooltip, Popover, Popper, Modal, Backdrop, Fade,
Autocomplete, Select, MenuItem, FormControl, InputLabel, FormHelperText,
Accordion, Stepper, Button, IconButton, Card parts, Divider, Alert, Chip,
CircularProgress, LinearProgress, Skeleton, TextField, Checkbox, Radio, Switch,
FormControlLabel, Dialog parts, Drawer, Tabs, Tab and table parts.

**Differences from MUI:**

- No `sx` or `theme`; use `className` or `style`.
- `Grid` spacing takes numbers, not per-breakpoint objects.
- `TextField`'s `ref` is the input, not the wrapper.
- `color="info"` looks like `primary`.
- `Select` and `TextField select` are native selects.
- `Autocomplete` filters on the label; `renderInput` is only read for its
  `label`, `placeholder`, `helperText` and `error`.
- `TableCell` needs `header` to render a `<th>`.

**Not included:** date and time pickers, data grids, snackbars and icons. Keep
MUI for these. MUI X pickers need `@mui/material`, so an app that uses them
keeps MUI installed.
