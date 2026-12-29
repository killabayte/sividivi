import type { Words } from "./language.ts";

const contact = "https://github.com/killabayte/sividivi/issues";

export function About({ words }: { words: Words }) {
  return (
    <main class="about">
      <h1 tabIndex={-1}>{words.aboutTitle}</h1>
      <section><h2>{words.game}</h2><p>{words.gameText}</p></section>
      <section><h2>{words.old}</h2><p>{words.oldText}</p></section>
      <section><h2>{words.made}</h2><p>{words.madeText}</p></section>
      <section><h2>{words.stays}</h2><p>{words.staysText}</p><p>{words.hostText}</p></section>
      <section><h2>{words.sharing}</h2><p>{words.sharingText}</p></section>
      <section>
        <h2>{words.licence}</h2>
        <p>{words.licenceText} <a href={contact}>{contact.replace("https://", "")}</a></p>
      </section>
      <a class="quiet return" href="#/"><span aria-hidden="true">←</span> <span>{words.toTable}</span></a>
    </main>
  );
}
