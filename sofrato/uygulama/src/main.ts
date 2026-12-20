import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/fraunces/opsz-italic.css";
import "@fontsource-variable/figtree/wght.css";
import "./tasarim/temel.css";
import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.getElementById("uygulama")! });
