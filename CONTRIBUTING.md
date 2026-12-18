# Build from a moment you remember

Start with a sentence someone could try. “When I guard at the last instant, I want to hear the answer before I see the flash.” Put that sentence in your change and say what actually happened.

| If you care about… | Start with… | Check it by… |
| --- | --- | --- |
| How a hit feels | [The 120 Hz fight](src/sky-law.mjs) | Repeating the same two input tracks, then changing one move |
| How speed reads | [The camera](src/sky-lens.mjs) and [the sky](src/sky-city.mjs) | Watching both pilots on a wide and a narrow screen |
| What crosses between scenes | [The player](src/veil.js) and [the rules for a visit](docs/channel.md) | Leaving mid-action, coming back and checking the first input |
| How someone new gets in | [The invitation](src/invitation.mjs) | Handing over the keyboard before you explain anything |
| A new reason to listen | [The answering voice](src/answering.mjs) | Playing two phrases that differ by exactly one note |

## Before sending a change

- Use Node.js 20 or later and `npm ci`. Edit the source, run `npm run build` and commit the updated portable files with the source. Run `npm test` and `npm run check`.
- Add one small test that would catch the old behavior. Report the device, browser, what you tried and anything you could not verify. Keep synthetic replay results separate from measurements of people playing together.
- Keep the sample useful offline. Prefer a visible, reversible choice. Check keyboard play, reduced motion and sound off. Don't require a camera, a subscription or a background process.
- Use work you can share under this project's [MIT license](LICENSE). Include provenance and notices for any dependency or asset. Use made-up test data. Leave personal notes, posts, recordings, exported inputs and credentials out of the patch.

A good first contribution can be a short, reproducible issue. Tell us where you were, what you did, what you expected and what surprised you. You can leave your identity and your play data out of it.
