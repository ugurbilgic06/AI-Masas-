import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./tasarim/temel.css";
import { mount } from "svelte";
import App from "./App.svelte";
import { MARKA, YEREL } from "./cekirdek/dil";

// Sayfa dili büyük harf dönüşümünü de belirler (Türkçede i → İ); başlık markayla aynı.
document.documentElement.lang = YEREL;
document.title = MARKA;

mount(App, { target: document.getElementById("uygulama")! });
