# Interdimensional Cable

**Everyone on this ferry can fly. Why take the boat?**

Because you can sit beside someone.

![The night ferry on its way into the light](assets/book/03.jpg)

Play in the same sky, change the channel and listen for the part of the last world that came with you. This is a small, playable experiment in building a shared world out of independent games.

[**Download the player**](https://github.com/DrealR/interdimensional-cable/releases/latest/download/play.html) · [Get the source ZIP](https://github.com/DrealR/interdimensional-cable/archive/refs/heads/main.zip) · [Make a channel](docs/channel.md)

## Your first crossing

Save `play.html` to your computer. Open it in a recent desktop browser with WebGL 2 and a keyboard. All the images, scenes and sounds needed for this sample are in that one file. You can disconnect from the internet. No account or setup.

1. Press **/**, type **new here**, then hit **Enter** for a boarding pass. Or go straight to **let’s fight**. Playing alone? Try **train with Mei** or **watch**.
2. Fly at each other. Rush, then hold strike. Try guarding just as the other pilot reaches you.
3. Press **/** and type **shape your light**. Watch where you both went. Then ask for **ferry**. Listen for the three notes you made together.
4. Play an answer with **Z X C** or **J K L**. Type **back** to pick up the fight. Change one move and listen again.

| In the sky | Chai · left | Mei · right |
| --- | --- | --- |
| Fly | W A S D | Arrow keys |
| Rush | H | Semicolon |
| Strike | F | K |
| Guard | G | L |
| Pulse | R | I |

**Shift + /** gives the second pilot a turn to ask. During a change, either person can say **stay**. Try **change the channel**, **show physics**, **cinema**, **book**, **quiet** or **help**. These are typed phrases. The game never turns on a microphone.

## Four other doors in the source download

| Open | What to try |
| --- | --- |
| `index.html` | The ferry with its controls visible. Choose **Channels**, **Skipstones** or **Afterlight**, then invite Chai to play a phrase. |
| `bell.html` | The aerial duel on its own. After the round, **Help test** runs the same inputs at different display rates on your device. |
| `guest.html` | A tiny guest game. Open it beside the ferry to see the other side of the crossing. |
| `spot.html` | A fieldbook. Bring one public post link and a question of your own. Write down what changed after you tried it. |

The optional [Fieldbook extension](spot/) adds a context menu for a post you choose on X. To try it in Chrome 116 or later, open `chrome://extensions`, enable developer mode and load the unpacked `spot` directory. It has no host permissions, feed reader or posting access. The separate fieldbook works without installing anything. [Data and permissions](SECURITY.md).

## Build one small thing

Try `node examples/other-shore.mjs C1-DEG-13-33`. Change the answer in that file and play it on the ferry. The [postcard format](docs/postcards.md) is small enough to pass by voice or on paper.

For a live connection, run `npm run visit` and open the first local address it prints. The ferry and guest run on **two different origins**, both on your machine. Pick a guest in **Channels**. Stop both servers with **Ctrl+C**. Read [how the guest chooses what to share](docs/channel.md).

To change the player, use Node.js 20 or later and npm from a checkout.

```sh
npm ci
npm test
npm run check
# After editing src/, spot/ or examples/
npm run build
npm run check
```

The browser files are generated. A clean build should reproduce all five. `node examples/rehearsal.mjs` mixes 200 simulated control tracks into two pilots and compares the same ten seconds at six display rates. This is a local replay test. The sample supports two people at one keyboard.

[Contributing](CONTRIBUTING.md) · [MIT license](LICENSE) · [Three.js notice](THREE-LICENSE.txt)
