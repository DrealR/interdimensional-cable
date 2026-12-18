# What crosses the window

The offline player uses bundled scenes. They are trusted code and can see the local player. Never insert a third-party page, an arbitrary string or a URL into the built-in scene list. Treat generated HTML like any other program before you open it.

## Separate creators

The [two-origin example](docs/channel.md) is for two cooperating creators. Only the local rehearsal uses plain HTTP on loopback. Use separate HTTPS origins, restrictive framing policies on both sides and a pinned parent and guest for a hosted connection. Preserve the iframe sandbox. Keep messages small and check the source window, origin, version and shape. The bundled offline guest runs with scripts in an opaque sandbox and sends a greeting with no personal data.

A guest is free to decline. Never work around a framing restriction. For an unrelated site, keep it in its own browser tab. Agree separately with a creator before making, sharing or broadcasting copies of their material.

## What stays here

- **Game.** The sample uses local controls. Test runs replay two tracks on this device. Exporting the current paired inputs requires both boxes to be checked. Files you save remain yours to manage. The game does not connect accounts or pool subscriptions.
- **Fieldbook.** A selected public post URL and any text you choose can become a local note. The extension transfers an explicit menu selection via session storage. Saved notes use browser storage and can outlive the tab. Use the fieldbook controls to remove them. Treat exported files as personal. The sample does not read timelines or send posts.
- **Code.** Do not include keys, browser profiles, live account data, personal screenshots or private conversations in a report. Reproduce problems using an invented note, a sample postcard or synthetic input.

For a security issue use GitHub’s private vulnerability reporting option if available. Otherwise open an issue asking for a private contact without including sensitive details or reproduction steps.
