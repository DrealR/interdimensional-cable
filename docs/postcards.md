# How two worlds trade a song

You can make a channel on another computer, write it in another language, or never connect it at all. The little bridge between the examples is a twelve-character postcard someone can read aloud.

Try `node examples/other-shore.mjs C1-DEG-13-33`. This independent show moves the first note to the end and lights its last house. Change its rule, then take the new postcard back to Lantern Bay. No registration, server, account or access to the rendering engine is required.

## Version 1

`C1-DEG-13-33` plays D4, E4, G4, uses colour 1, and carries light in the first two windows. The string is ASCII.

| Part | Allowed values |
| --- | --- |
| C1 | Literal version |
| DEG | Exactly three choices, each D, E or G. Repetitions welcome |
| 1 | One colour digit. 0 is amber, 1 is sea glass, 2 is violet |
| 3 | One digit 0 through 7. Bits 1, 2 and 4 light the left, middle and right window |
| 33 | Check digits for the first nine characters, including the two hyphens |

Start the check at zero. For every character in the body, multiply the check by 31, add the ASCII value and take the remainder modulo 97. Pad with a leading zero if necessary. Append a hyphen and the check. A reader can ignore outer spaces and accept lower case. Reject non-printable characters, strings longer than 24 before trimming, unsupported versions and all malformed fields. A second test vector is `C1-DEG-00-96`.

The check catches typos. It does not authenticate a sender. Anyone can make every code. Never use it to grant privileges or prove a payment, score or identity. It contains no executable content or network address. Exchange by choice. No show needs to trust another show, and no one has to answer.
