# Security Policy

## Reporting a vulnerability

Please report suspected vulnerabilities **privately** through GitHub
security advisories:

<https://github.com/Munawarhussain729/uniskin/security/advisories/new>

Do not open a public issue for a security problem. A good report
includes:

- what you found and where (package, file, version)
- steps to reproduce, if you have them
- the impact you believe it has

We aim to acknowledge reports within a few days. If a report is
accepted, we work on a fix, credit the reporter in the advisory (unless
they'd rather stay anonymous) and coordinate disclosure timing before
anything is made public.

## Trust boundary

An adapter is not inert configuration: resolving `adapter: "./x.js"` (or a
package name) **executes that JavaScript in the build process** with the
build user's privileges — including CI runners holding npm tokens. Treat
the `adapter:` option in CSS and every adapter file like a build script:
only load adapters you control or have audited, and review changes to the
`@plugin` line or lockfile entries the way you would review a new
`postinstall` script. The plugin warns when a path adapter resolves
outside the project root.

## Scope

Uniskin is a build-time Tailwind CSS plugin: it emits CSS, ships no
runtime JavaScript and makes no network calls. Reports about the
`uniskin` plugin, the `uniskin` CLI and all published `@uniskin/*`
adapters — currently `@uniskin/shadcn`, `@uniskin/daisyui`,
`@uniskin/bootstrap`, `@uniskin/flowbite` and `@uniskin/radix` — are in
scope. Issues confined to
the private demo apps (`apps/playground`, `apps/site`) are still welcome
but lower priority — they are never published.

## Supported versions

Only the latest published `1.x` release receives fixes. Please
reproduce against `latest` from npm before reporting.
