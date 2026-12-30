# SiviDivi

Three old ways of asking a question, laid out as real objects on one table: **runes**, **biorhythms** and the **Book of Changes**. A free website for fun and rest.

> **Sivi** from Sivilla, the Sibyl who foretold in the ancient world, and **Divi** from divination. Depending on the selected language, the page is titled Divination, Віщування or Прорицания.

**Status: the runes are open, in three spreads: one rune, two or three, each once a day. The rune of the day comes with a picture for the family chat.** The runes come first, then the biorhythms, then the Book of Changes. The site: <https://killabayte.github.io/sividivi/>.

- **Close to the sources.** Yarrow stalks are counted the way Zhu Xi describes it, scattered lots follow Tacitus, and what is a modern custom is labelled as one.
- **Easy for the person.** A touch for each rune, a well-written story for each. All the counting stays under the hood.
- **Yours.** Themes to choose from, no account needed to play, no analytics. A free account will carry saved readings to other devices.

It is a game with old signs. It tells you a legend and hints at your day. Fifteen runes can also fall upside down and then tell another one, after the Eddas and the sagas. It does not know your future.

| Document | What is in it |
| --- | --- |
| [System design](docs/DESIGN.md) | The three oracles, the look, accounts, architecture, order of work |
| [Milestones](https://github.com/killabayte/sividivi/milestones) | What comes when |
| [Issues](https://github.com/killabayte/sividivi/issues) | One issue, one pull request |

## Try it on your computer

You need Node.js 24 (`nvm install` reads the version from `.nvmrc`) and Chrome for the browser tests.

```sh
cd web
npm ci
npm run dev
```

`npm run check`, `npm test`, `npm run build` and then `npm run e2e` are the checks of every pull request.

License: [Apache 2.0](LICENSE). The fonts Source Serif 4 and Golos Text are under the SIL Open Font License. For the sources of the sounds, see [`web/src/art/sounds/README.md`](web/src/art/sounds/README.md).
