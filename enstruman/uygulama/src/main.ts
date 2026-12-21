import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/inter/wght.css";
import "./tasarim/temel.css";
import { mount } from "svelte";
import { dilHazirla } from "./dil/dil";

// Önce dil sözlüğü, sonra uygulama: modüllerdeki t() çağrıları doğru dili görür.
dilHazirla()
  .catch(() => undefined)
  .then(() => import("./App.svelte"))
  .then(({ default: App }) => mount(App, { target: document.getElementById("uygulama")! }));
