import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/inter/wght.css";
import "./tasarim/temel.css";
import { mount } from "svelte";
import { dil, dilHazirla } from "./dil/dil";
import { icerikCevirisiHazirla } from "./icerik/ceviri";

// Önce dil sözlüğü ve içerik çevirisi, sonra uygulama: modüllerdeki t() çağrıları ve katalog doğru dili görür.
dilHazirla()
  .catch(() => undefined)
  .then(() => icerikCevirisiHazirla(dil()))
  .catch(() => undefined)
  .then(() => import("./App.svelte"))
  .then(({ default: App }) => {
    mount(App, { target: document.getElementById("uygulama")! });
    document.getElementById("acilamadi")?.remove(); // çok yavaş açılan telefonda index.html'deki uyarı kalmasın
  });
