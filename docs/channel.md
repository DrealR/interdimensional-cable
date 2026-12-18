# Let one world answer another

Decide what the visitor can do, what crosses the water and how it ends. In the sample the visitor can play three notes, the ferry hears which bells rang, and the player can take over at any point.

## See it with two windows

From the checkout run `npm run visit`. Two servers listen on random ports on `127.0.0.1`. Open the printed ferry address and choose **Channels → Skipstones**. Try the illuminated stone yourself. Choose **Let Chai play**. Watch for **Your turn**. **Stop Chai** and the return button work even if the guest has no more music to play. Press Ctrl+C in the terminal to close both servers.

To see what the guest owns, open its printed address directly. Try it again with `#afterlight` on the end. Both games work independently. The guest decides the next legal move. In this example Chai follows its rule for one phrase.

## Make your own answer

1. Start with a copy of [the guest](../src/shore.js) and [its page](../src/shore.html). Try changing the order of the three notes in [the path table](../src/memory.mjs). Leave the ferry alone.
2. Run `npm run build`. Restart `npm run visit`. The guest should feel different while the ferry still hears the same three possible bells.
3. Try to interrupt a phrase. After stopping, a manual move should still work. Return to the ferry mid-note and check that it stays quiet. Cover your rule and its interruption in `tests/`.
4. If it should never connect live, use [a postcard](postcards.md) instead.

## The live conversation

The [example server](../examples/two-shores.mjs) gives the guest the exact parent origin and allows that parent in `frame-ancestors`. It adds the guest origin to the parent's `frame-src`. In a hosted project choose separate HTTPS origins under the two creators’ control and agree on the visit. Ordinary links, posts, public visibility and the ability to open a page do not grant that agreement.

The [ferry](../src/other-shore.mjs) creates one iframe, attaches the listener, and waits for the guest. The guest sends the literal `night-ferry/1` to its configured parent and transfers one port of a new `MessageChannel`. The receiver checks the exact frame, source origin, greeting and number of ports. After that all messages use the port.

| Direction | Message | Meaning |
| --- | --- | --- |
| Ferry → guest | `{v:1, kind:'skip'}` or `{v:1, kind:'memory'}` | Choose the agreed game once |
| Ferry → guest | `'one-phrase'` | Take a short turn when the human asks |
| Ferry → guest | `'stop'` | Cancel pending moves |
| Guest → ferry | `{v:1, id:1, kind:'bell', lane:0}` | A note was played. Lanes 0, 1, 2 mean D, E, G |
| Guest → ferry | `{v:1, id:2, kind:'rest', lane:-1}` | Hand control back |
| Guest → ferry | `{v:1, id:3, kind:'finish', lane:-1}` | The crossing is complete |

The [reader](../src/conductor.mjs) accepts consecutive integer IDs from 1 through 65535 with four exact fields. Each new connection starts at 1. An invalid packet never advances the sequence. The receiver allows a burst of 16, restores one credit per 55 ms, and detaches when flooded. A silent guest gets a visible fallback after five seconds. Leaving closes the port and removes the frame.

The guest can report a bell even when a person is playing. This is sound and play data only. Never use it as proof of identity, a high score, a payment or consent. Keep the trusted built-in scenes in `play.html` separate from the guest protocol. See [boundaries](../SECURITY.md).
