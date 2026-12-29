import "@fontsource-variable/golos-text";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import { render } from "preact";
import { App } from "./app.tsx";

render(<App />, document.getElementById("app")!);
