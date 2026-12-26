import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js";
import { Universe } from "./universe.js?v=text-rose-detail3-20261226";
import { RoseScene } from "./rose.js?v=text-rose-detail3-20261226";
import { loadTranslations } from "./translations.js?v=text-rose-detail3-20261226";
import { easeInOutCubic, easeOutCubic } from "./animations.js?v=text-rose-detail3-20261226";

const cosmos = document.querySelector("#cosmos");
const universe = new Universe(cosmos);
const webgl = document.querySelector("#webgl");
const eyebrow = document.querySelector("#scene-eyebrow");
const loveWord = document.querySelector("#love-word");
const translationEl = document.querySelector("#scene-translation");
const finalMessage = document.querySelector("#final-message");
const bloomButton = document.querySelector("#bloom-button");
const soundButton = document.querySelector("#sound-button");

let translations = [];
let rose;
let startTime = performance.now();
let bloomRunning = true;
let currentBloom = 0;
let translationTimer;
let audioContext;
let audioNodes;

function setVisible(element, visible) {
  element.style.opacity = visible ? "1" : "0";
  element.style.transform = visible ? "translateY(0)" : "translateY(12px)";
}

function startTranslations() {
  if (!translations.length) return;
  let index = 0;
  clearInterval(translationTimer);
  translationEl.textContent = `${translations[index].text} — ${translations[index].language}`;
  translationEl.style.opacity = "1";
  translationTimer = setInterval(() => {
    translationEl.style.opacity = "0";
    setTimeout(() => {
      index = (index + 1) % translations.length;
      translationEl.textContent = `${translations[index].text} — ${translations[index].language}`;
      translationEl.style.opacity = "1";
    }, 650);
  }, 3200);
}

function startBloom(reset = true) {
  if (reset) startTime = performance.now();
  bloomRunning = true;
  eyebrow.style.opacity = "0";
  loveWord.style.opacity = "0";
  loveWord.style.transform = "translateY(12px)";
  translationEl.style.opacity = "0";
  finalMessage.style.opacity = "0";
  clearInterval(translationTimer);
  if (rose) {
    rose.bloom(0);
  }
}

async function init() {
  try {
    translations = await loadTranslations();
  } catch (error) {
    console.error(error);
  }
  rose = new RoseScene(THREE, webgl, translations);
  startBloom();
  requestAnimationFrame(frame);
}

function frame(now) {
  const elapsed = now - startTime;
  universe.render(now - (frame.last || now));
  frame.last = now;

  let bloom = 0;
  if (elapsed < 13000) {
    if (elapsed > 700) eyebrow.style.opacity = String(Math.min(1, (elapsed - 700) / 2200));
    if (elapsed > 2600) {
      const firstLight = easeOutCubic(Math.min(1, (elapsed - 2600) / 2600));
      bloom = firstLight * .12;
    }
    if (elapsed > 4200) {
      bloom = .12 + easeInOutCubic(Math.min(1, (elapsed - 4200) / 7000)) * .88;
    }
    if (elapsed > 9800) {
      loveWord.style.opacity = String(Math.min(1, (elapsed - 9800) / 1800));
      loveWord.style.transform = `translateY(${12 - Math.min(12, (elapsed - 9800) / 150)}px)`;
    }
    if (elapsed > 11200) {
      finalMessage.style.opacity = String(Math.min(1, (elapsed - 11200) / 1700));
    }
  } else {
    bloom = 1;
  }

  bloom = Math.max(0, Math.min(1, bloom));
  currentBloom = bloom;
  rose.bloom(bloom);
  rose.render(now, bloom);

  if (elapsed > 10500 && translationEl.dataset.started !== "true") {
    translationEl.dataset.started = "true";
    startTranslations();
  }
  requestAnimationFrame(frame);
}

bloomButton.addEventListener("click", () => {
  translationEl.dataset.started = "false";
  startBloom(true);
  const burst = universe.canvas;
  burst.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.18)" }, { filter: "brightness(1)" }], {
    duration: 1800,
    easing: "ease-out"
  });
});

function toggleSound() {
  if (audioContext) {
    const gain = audioNodes.gain;
    const enabled = soundButton.getAttribute("aria-pressed") === "true";
    gain.gain.cancelScheduledValues(audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(enabled ? 0 : .018, audioContext.currentTime + .8);
    soundButton.setAttribute("aria-pressed", enabled ? "false" : "true");
    soundButton.setAttribute("aria-label", enabled ? "Enable ambient sound" : "Disable ambient sound");
    return;
  }

  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  audioNodes = { gain: audioContext.createGain(), oscillators: [] };
  audioNodes.gain.gain.value = .018;
  [55, 82.5, 110].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = index === 0 ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.value = index === 0 ? .7 : .18;
    oscillator.connect(gain).connect(audioNodes.gain);
    oscillator.start();
    audioNodes.oscillators.push(oscillator);
  });
  audioNodes.gain.connect(audioContext.destination);
  soundButton.setAttribute("aria-pressed", "true");
  soundButton.setAttribute("aria-label", "Disable ambient sound");
}

soundButton.addEventListener("click", toggleSound);

document.addEventListener("visibilitychange", () => {
  if (document.hidden && audioContext && soundButton.getAttribute("aria-pressed") === "true") {
    audioContext.suspend();
  } else if (!document.hidden && audioContext) {
    audioContext.resume();
  }
});

init();
