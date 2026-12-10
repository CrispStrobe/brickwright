# Build your own lesson

These are new exercises for the two [book activities](teaching.md). The
examples below start from the standalone selector. Both editions use the
same keys. The book tour starts in guided mode, so GREETER first asks for a
mood and greeting, and RIVERGAME needs confirmation at each crossing.

## GREETER · Which rule wins?

Suppose Ada gets a special message when she comes back curious. Should the
program check her usual welcome first? Try both orders.

1. Type `Ada`, press Return and choose **D** on her card.
2. Press **1**, then **4 0 0**. These choices accept any mood, visit and
   voice. Type `Glad to see you!` and press Return.
3. Press **2**, then **2 2 1**. Choose a reply such as
   `Shall we try a new experiment?` and press Return. The conditions mean
   curious, visiting for at least the second time, with a warm voice.
4. Press **M** twice and **V** once to simulate that visit. Both rows
   match. Row 1 gets all 36 cases, leaving zero for the new reply.
5. Press **U 2**. This swaps the second rule with the one above it. Now
   the special reply wins twice, once for visit 2 and once for visits 3
   and up. The general welcome gets the other 34 cases.
6. Press **S** to try another voice. **P** poses a new case. Predict the
   winning row with **1–3**, or **0** for the mood table. The trace shows
   every match, the winning rule and the resulting reply.
7. Press Space to return. Ada is still on her first visit. Choose **N**,
   type `ADA`, press Return and choose **M 2**. Now her actual card should
   show the experiment.

Each visitor has three priority rows. Choose a row to replace it. Space
cancels while choosing conditions. In the text field, a blank line cancels.
Choose the row and press **D Y** to delete it. The four mood responses
under **L** serve as defaults if no priority rule matches. The ordinary
prediction exercise on the card treats a custom priority reply as **T**.

The test space contains four moods, three visit classes and three voices.
The second visit class tests exactly visit 2. A rule marked `2+` matches
that class **and** the third one. The counts show how often each rule wins
across these 36 cases, independently of the visitor's real history. Every
press of **P** advances by 13 cases, visiting all 36 before repeating in
the same editor session.

Forgetting the visitor clears their priority rows too. The browser's learner
record counts edits and scored predictions. **Save rules** separately downloads
the current visitor's voice, four mood actions with any custom replies and
three ordered priority rules as JSON. Check the replies before sharing.
The visitor's name, separate greeting and counts stay behind. Stop the
program, pick either language, choose **Open rules…** and enter a name.
Only the first visitor receives the rules. Text is preserved as written.

## RIVERGAME · Can you fix an impossible puzzle?

1. Press **D** at the boat or **L D** through the River Lab.
2. Press **K**, type `00157` and press Enter. Both banks are safe at
   the start and finish. Yet all three pairs need supervision, so the
   first crossing always leaves an unsafe pair. The editor blocks play.
3. Press **2** to remove the chicken-and-grain rule. The code changes to
   `00155`. Two shortest routes now take seven crossings apiece.
4. Press Enter to play. Press **L C 0** and predict what would happen
   if the farmer left alone. **5** means both the fox-and-chicken risk
   and the fox-and-grain risk. **X** rejects the proposed move.
5. Try **H** for a hint. One shortest solution is `F 0 C F G 0 F`.
   Can you find the other one? Press **R** to try again from your design.

### Make a challenge for a friend

| In the editor | Effect |
| --- | --- |
| T or up/down | Switch between the start and goal rows. |
| M, F, C, G | Move the farmer, fox, chicken or grain to the opposite bank on that row. |
| 1, 2, 4 | Toggle the pairs F+C, C+G and F+G that require supervision. |
| K | Enter a five-digit code. Backspace corrects a digit. Enter previews it. X leaves the code field. |
| R | Restore the current puzzle's original start, goal and rules. |
| X | Discard the draft and resume even a partly boarded boat. |
| Enter or Space | Start the accepted puzzle, replacing the current journey. |

Write down the five digits to share or reopen a design in either language.
Each of the first two pairs of digits represents a bank arrangement from
`00` to `15`. Add 1 for the farmer, 2 for the fox, 4 for the chicken and 8
for the grain on the far bank. The last digit is the sum of the enabled
pair rules, from 0 to 7. For example, `00053` asks for the farmer and
chicken on the far bank, with both usual hazards. It takes one crossing.

### Exchange a puzzle

Choose **Save puzzle** in the browser during design to keep the three
values, including a draft with no solution. Confirm or cancel a code
before saving. During play the file holds the starting state, goal and
rules, so another learner starts with no moves or hints. Choose **Open
puzzle…** in the stopped selector to inspect the challenge in the maker.
Compare both languages using the same JSON file. The program checks the
banks and reachability again before play.

### Why does the maker allow only some designs?

Of 2,048 codes, **936** describe playable challenges. Checking in order
rejects 608 unsafe starts, 388 unsafe goals after a safe start, 90 identical
safe endpoints and 26 pairs of safe endpoints without a connecting route.
The editor counts shortest paths using a breadth-first search over the 16
arrangements. The same rules drive hints, predictions, guided warnings and
the replay. A custom win adds to the completion and shortest-route counters
as appropriate. The five preset completion marks remain separate.

The native checks in `tests/electron-starter-author.test.mjs` compare all
codes to a separate search from the goal and verify the GREETER rule order.
The bilingual journeys in `tests/electron-starter-author-sdl.test.mjs` use
real key events in BBCSDL.
