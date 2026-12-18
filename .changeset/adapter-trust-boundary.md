---
"uniskin": patch
---

Strengthen adapter validation: modules whose exports have the adapter
shape but malformed fields (non-string `name`, non-record `tokens`,
non-object `components`, …) are now rejected with a message naming the
field instead of producing half-merged CSS. Path adapters resolving
outside the project root now print a one-time warning — loading an
adapter executes its code in the build; see SECURITY.md's new "Trust
boundary" section.
