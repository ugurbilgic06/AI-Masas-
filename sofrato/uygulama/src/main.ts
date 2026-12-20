import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./tasarim/temel.css";
import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.getElementById("uygulama")! });
