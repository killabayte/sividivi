# System design

Three old ways of asking a question, laid out as real objects on one table: runes, biorhythms and the Book of Changes. A free website for fun and rest.

**The promise:** exact where a historical source exists, plainly labelled where it does not. All the counting stays under the hood. The person does one small physical thing and gets a short, well-written text.

The owner's order: runes, then biorhythms, then the Book of Changes, in the end one product with a free account.

**One family, separate pages.** Each part is a page of its own, with its own look, title, picture for the link, icon for the phone and script. The runes stay at the main address, the biorhythms get `/biorhythms/`, the Book of Changes `/changes/`. They share one site, one project, the language, the sound and later the account. Ordinary links lead from one to another, and a part that is not ready is not mentioned. The owner decided so on 30 December 2026, before the second part began. Until then the page had been planned with tabs.

## 1. Principles

1. **One gesture, one answer.** The rune of the day takes a minute or so, three runes a few minutes. The rest is for the curious.
2. **The oracle answers once.** There is no "again" button after a reading. Hexagram 4 says that the first question is answered and the repeated one is not, and Tacitus reports that after a "no" the lots were not asked about the same matter again that day. The rune of the day can be shared as a picture. Later each rune of a reading opens in the library.
3. **Honest and still magical.** One sentence in About says that this is a game with old signs. Each custom is marked "from the sources" or "modern custom". Our own sentences to the person hint and never instruct: under the title "What will be" they still say "perhaps", and nobody is advised about health, death or money. Quotations and translations of the sources stand apart from them, name their source and keep the language of the original, also when it speaks of wealth, illness or lawsuits.
4. **Play first.** Everything works without an account. An account is free and carries saved readings and settings to other devices.
5. **Private by construction.** The host receives the ordinary requests for the site. Readings, settings and birth dates of guests stay in the browser. Only the choice of sound can be told from the requests: the browser asks for the piece of music that was chosen. After sign-in, settings and the readings which the person saves or imports go to our server. Birth dates are never part of an account. Sharing makes a picture on the device and hands it to the place the person chooses. There is no field for the question: it stays in the head. No analytics, no third-party requests, no AI service.

## 2. Runes

24 runes of the Elder Futhark with reconstructed names, in plain historical forms drawn by us, and the blank rune of Odin, the owner's choice. It is known from a book of 1982, and the site says so. A stone can fall upside down, also the owner's choice and a modern custom: 15 runes do. Eight look the same either way, the blank one has no top, and Sowilo, which was cut both ways round, always falls upright. In Russian and Ukrainian the names are the ones that books on divination use, for example Перт and Тейваз. Uncertain names and meanings, for example Perthro, are marked as uncertain.

| Mode | Positions | Label |
| --- | --- | --- |
| Rune of the day | What is now. It stays the same until local midnight | Modern custom |
| Three runes | What was / What is / What will be | Scattered lots and three picks are in Tacitus, *Germania* 10. He does not call the marks runes. The positions are modern |
| Two runes | What is / What will be | Our own |

**The draw.** 25 finds from a shore, 19 stones, five pieces of wood and one of antler, fall face down on the cloth, and no two are alike. The person chooses how many before the cast and then touches one, two or three. Each turns over before the next is touched, and the title says what the next one is for. Each of the three spreads answers once a day, on its own. The browser shuffles once when they fall (`crypto.getRandomValues`, Fisher-Yates with rejection sampling), and for each rune that can be reversed it draws the side, both equally likely. The stone you touch is the stone you get, and it stays the same stone after the turn. The carving is a layer of its own that goes on any find, so no back gives a rune away. Only the blank rune changes its stone: it turns into Odin's, a dark pebble with a hole, after the Stone of Odin that stood at Stenness in Orkney until 1814. Themes and animation never change a draw.

**The reading.** The texts are written in advance, no AI service answers the person. Sixteen runes have an upright legend of about seventy words, always about somebody else: it is strange, it takes a turn and it does not explain itself. Some legends retell a saga or the Edda, the others are ours. Then one sentence turns to the person, and only here the reading says "you". There are three such closings for every story, for what was, what is and what will be, and the place of the rune in the draw chooses one. A reversed rune has a story of its own, told after the Eddas and the sagas, two or three times as long and with a beginning, a turn and an end. Its sense is what the reversed rune means to people who read runes today: loss for Fehu, a misunderstanding for Ansuz, a delay for Raido. No old source knows such meanings. The nine carved runes that always fall upright (Gebo, Hagalaz, Naudiz, Isa, Jera, Eihwaz, Sowilo, Ingwaz, Dagaz) mean the same either way up. Each has one whole story of our own, as long as those of the reversed runes, and in it something comes out the same from either side: the first tooth and the last, two people who bring each other a gift in the same night. The closing after a longer story, usually two or three sentences, says its sense in plain words, without a threat and without advice. The sense of the rune is in the legend and in the closing, so no reading needs an explanation, a question or advice. Behind "Name and use" stand the meaning of the name, one fact about the old use of the rune, and the source of the legend or the words that it is our own.

**The library.** All 25 runes can be opened and read. A note "Why three" may tell about the Norns and says that no source ties them to this draw.

## 3. Biorhythms

`100 * sin(2 * pi * d / P)`, where `P` is 23 days (physical), 28 (emotional) and 33 (intellectual), and `d` is the number of whole calendar days from the birth date to the chosen date. Both dates become day numbers without time zones. "Today" is the local date of the device. Overall is the mean of the three, which is a convention. A curve crosses on day `d` when there is a whole number `k` with `2d <= k * P < 2(d + 1)`: whole numbers only, and a zero exactly at midnight belongs to the day which begins there. About says that the theory was tested and did not hold, and that this part is a retro toy.

The avatar is a **cat** on the same table. Physical sets its pose, emotional the tail and the warmth of colour, intellectual the eyes and ears, overall the weather in the window behind it. On a crossing day it balances on the edge of the table. A low cat sleeps, it is never ill or sad. One geometry is drawn three ways: a pen doodle, a glowing line, a chunky LCD pet.

To do on this page: drag the paper through time and watch the cat, see how many days old you are and your next round day (the next multiple of 1,000), compare with a friend's birthday, share the cat. Birth dates stay on the device, also after login, and a shared picture never shows them.

## 4. Book of Changes

**Three coins (default).** Sides count 2 and 3, six throws from the bottom line up.

**Yarrow stalks**, the procedure of Zhu Xi. Fifty stalks, one set aside. One change: divide into two heaps, take one stalk from the right heap, count both heaps by fours, remove the remainders (an exact four counts as four) and the single stalk. After the third change the remaining 24, 28, 32 or 36 stalks divided by four give the line 6, 7, 8 or 9. Then all 49 stalks come together again. The person cuts the bundle once for each line, six swipes, and the counting plays by itself. Cutting all 18 times by hand is an option.

The cut itself is our modern simulation. The size of the left heap is drawn uniformly, anew for every change, from eight neighbouring sizes around the finger. For a bundle of `N` stalks the whole window is shifted, never clipped, to stay inside `1 .. N - 2`. With six swipes the finger sets the window of the first change of each line, and the other two windows lie around the middle of the bundle. With 18 swipes the finger sets every window. Both give exactly the traditional odds. We enumerated both ways: a uniform choice among all cuts would give 6 in 5.2% instead of 6.25% of lines.

| Line | Meaning | Coins | Stalks |
| --- | --- | --- | --- |
| 6 | yin, changes to yang | 1/8 | 1/16 |
| 7 | yang, stays | 3/8 | 5/16 |
| 8 | yin, stays | 3/8 | 7/16 |
| 9 | yang, changes to yin | 1/8 | 3/16 |

**What to read** follows Zhu Xi, *Yixue qimeng*, chapter 4:

| Changing lines | Text |
| --- | --- |
| 0 | Judgment of the first hexagram |
| 1 | That changing line |
| 2 | Both changing lines, the upper one leads |
| 3 | Both Judgments. The first leads if line 1 changes, otherwise the second |
| 4 | The two unchanging lines of the second hexagram, the lower one leads |
| 5 | The one unchanging line of the second hexagram |
| 6 | Judgment of the second hexagram. Hexagrams 1 and 2 have their own extra text instead |

The row for three lines was disputed and checked in the source: Hu Fangping's commentary (*Yixue qimeng tongshi*, part 2) lists the first ten results for hexagram 1 as "from Pi to Heng", and in all of them line 1 changes.

**Texts.** 64 Judgments, 384 lines and 2 extra texts: 450 pieces in each language, translated by us from the classical Chinese and shown beside the original, with a separate plain-words layer. A glossary fixes one rendering for each recurring formula (吉, 凶, 无咎). Checked against Legge (1882, public domain). About says that the translation was made with AI help and that no sinologist has reviewed it. The 64 Great Images can follow later.

## 5. Look

**Objects on a table in daylight.** Each part looks like the thing it physically is: stones and cloth, instruments of the 1970s, ink and bamboo. One light source, visible material, asymmetry, much empty space. Forbidden: purple gradients, gold serifs, stars, particles, blurred glass, fake runic letters.

| Part | Themes (the first is the default) | Signature moment |
| --- | --- | --- |
| Runes | Linen (stones from a shore, daylight), Hearth (oak, firelight), Frost (plum stone, a lamp indoors, frost on the window), Grove (a spring morning among plants, in green tones) | The stones fall, and the one you touch turns over |
| Biorhythms | Plotter (graph paper, pens), Phosphor (oscilloscope), LCD-75 (pocket calculator) | The pen races through your whole life up to today, and the cat puts a paw on the paper |
| Changes | Ink (paper, brush, seal), Bamboo (slips on indigo), Bronze (patina, coins) | Changing lines break or join, and one hexagram becomes the other |

From 31 December to 14 January, by the date of the device, Linen lies in candlelight with a candle, a mandarin and a twig of spruce on it. It is a look and nothing else: words, buttons and the draw stay as they are.

One excellent theme for each part comes first, the other two follow. The first screen is the cloth with the stones already on it, never a menu. A link in a messenger shows the pouch and three carved runes on the linen, the icon on a phone is one stone on red cloth.

DOM and SVG, animation only with `transform` and `opacity`, prepared textures, no WebGL. Canvas only for the picture to share and to cut a rune into its stone. The page asks for all stones and carvings every time, whatever is drawn. The music plays from the first touch, "Road to the inn" for a new visitor. It rises slowly, settles down and rises again, and it never breaks off. The sound of the stones is always there and has no switch, and the stones land when a knock is heard. Reduced motion is respected. Open fonts with good Cyrillic, served by us.

## 6. Accounts

User name and password, no email. DigitalOcean blocks outgoing SMTP, Google sign-in and passkeys often fail inside the browsers of messengers, and a name without an email is the least personal data. One recovery code is shown once, works once, is replaced after use, and using it ends all other sessions.

Stored: name, argon2id hash of the password, hash of the recovery code, settings, saved readings, hashes of session tokens. Buttons to export and to delete everything, a short privacy notice with a contact, a server in the EU, a line that the site is not for children.

## 7. Architecture

- **Web client:** Preact, TypeScript, Vite. The three oracles are pure modules without screen code. Texts are JSON files per part and language, loaded with the page of the part. Everything works without a server.
- **Languages:** one list of interface languages, and for each part a list of the languages in which its texts are complete. A test guards both. Every new feature brings its words, also in About, in all interface languages. If a part lacks the chosen language, it says so, shows the one it has, and keeps the choice for the other parts. One reading never mixes languages.
- **First release:** the client alone, as static files on GitHub Pages: relative asset paths, addresses after `#`, storage keys with a prefix. All sites under one `github.io` name share one storage: the prefix prevents mix-ups, it does not isolate.
- **The address is state.** What a browser stored under one address does not follow a redirect to another one. So the own domain is attached to Pages before people build up a history, and if the holiday release has to use the Pages address, About says so. The later server takes over exactly the same scheme, host and storage keys.
- **With accounts:** one Go binary with the embedded client, SQLite, Caddy for HTTPS, Docker Compose on one DigitalOcean server in Frankfurt.
- **API:** `POST /api/register`, `/api/login`, `/api/recover`, `/api/logout`; `GET`, `PATCH`, `DELETE /api/me`; `GET /api/me/export`; `GET`, `POST`, `DELETE /api/readings`.
- **Data:** `users`, `sessions`, `readings (id, user_id, kind, payload, created)`. The payload holds only what was drawn and the version of the texts, for example `{"v":1,"mode":3,"runes":[4,10,6],"reversed":[true,false,false]}`. The text itself comes from the files.
- **Security:** HTTPS, strict CSP, `HttpOnly; Secure; SameSite=Lax` cookie and an Origin check, limits on sign-in attempts, a nightly encrypted copy of the database outside the server, kept for seven days. The privacy notice says so, and a restore must not bring deleted accounts back.
- **Tests, few and useful:** unit tests of the three oracles, a check that no text is missing in an enabled language, a few browser tests of the main path. GitHub Actions runs them on every pull request.

## 8. Order of work

One issue, one pull request each. The issues hold the details.

| Milestone | Issues | What a person can do after it |
| --- | --- | --- |
| **1. New Year: runes for everybody** (31 December 2026) | shell and publishing; rune drawings and daily texts; rune of the day; sharing and a short About | Open a public address on a phone, draw, and send the picture to the family chat |
| **2. Runes complete** | own domain; library; three runes; two runes; themes Hearth, Frost and Grove; sound; further languages | Ask a question, read about every rune, choose a theme |
| **3. Biorhythms** (14 January 2027, Old New Year) | engine, chart and Plotter; the cat; round days and a friend; Phosphor, LCD-75 and sound | Drag the paper through their life and send the cat |
| **4. Accounts** | server, registration and sessions; recovery, export and deletion; readings on every device; production server and backup | Sign in for free and find the saved readings on another device |
| **5. Book of Changes** (6 February 2027, Chinese New Year) | engine; glossary and hexagrams 1 to 8; the other 56 in four parts; coins and Ink; library, saving and sharing; stalks; two more themes; more languages | Consult the book the way Zhu Xi describes it |

## 9. How these decisions were made

Three advisers (GPT-6.3 Astra, Claude Fable 5.2, Gemini 4 Neon) proposed independently and then argued about the merged draft, chaired by Claude Opus 5.6. Votes that were not unanimous:

| Question | Decision | Against |
| --- | --- | --- |
| Meaning of two runes | The owner: what is and what will be, no advice | The council had proposed If I do / If I do not |
| Texts of the runes | The owner: a legend about somebody else and a closing to the person | The council had proposed interpretations with a question to take along |
| The blank rune and reversed runes | The owner: both belong to the game | The council had left them out as modern |
| LCD-75 as a theme | Stays, judged again when it is drawn | Neon: three instruments are too cold for a holiday |
| Great Images in the Book of Changes | Later | Neon: they are the clearest pictures in the book |
| Languages of the first release | The owner: three from the start, in the order English, Ukrainian, СНГ | Fable: two languages on day one. Astra and Neon: one language first |
| Name | SiviDivi, the owner's own idea: Sivilla and divination | The council had proposed Zagadai, Znak and Kolo |
