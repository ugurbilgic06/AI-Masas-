import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-ext-400.css";
import "@fontsource-variable/instrument-sans/wght.css";
import "./tasarim/temel.css";
import { mount } from "svelte";
import { dilHazirla } from "./dil/dil";

// Önce dil sözlüğü, sonra uygulama: modüllerdeki t() çağrıları doğru dili görür.
dilHazirla()
  .catch(() => undefined)
  .then(() => import("./App.svelte"))
  .then(({ default: App }) => mount(App, { target: document.getElementById("uygulama")! }));
