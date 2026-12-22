const scrollRegion = document.querySelector("#invitationScroll");
const sections = [...document.querySelectorAll(".scroll-region .section:not(#welcome)")];
const navLinks = [...document.querySelectorAll(".bottom-nav a")];

const setActiveSection = (activeId) => {
  navLinks.forEach((link) => {
    const active = link.getAttribute("href") === `#${activeId}`;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
};

const sectionObserver = new IntersectionObserver((entries) => {
  const visibleSections = entries
    .filter((entry) => entry.isIntersecting)
    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
  if (visibleSections[0]) setActiveSection(visibleSections[0].target.id);
}, { root: scrollRegion, threshold: [0.2, 0.45, 0.7] });

sections.forEach((section) => sectionObserver.observe(section));

const heroMedia = document.querySelector("#heroMedia");
const openingCover = document.querySelector("#openingCover");
const experience = document.querySelector(".experience");
const invitationShell = document.querySelector(".invitation-shell");
const openInvitationButton = document.querySelector(".opening-compass");
const invitationSong = document.querySelector("#invitationSong");
const soundToggle = document.querySelector("#soundToggle");

const updateSoundToggle = () => {
  if (!invitationSong || !soundToggle) return;
  const isPlaying = !invitationSong.paused;
  const label = soundToggle.querySelector(".sound-label");
  const action = !isPlaying ? "Play" : invitationSong.muted ? "Unmute" : "Mute";
  if (label) label.textContent = action.toUpperCase();
  soundToggle.setAttribute("aria-label", `${action} invitation music`);
  soundToggle.title = `${action} invitation music`;
  soundToggle.setAttribute("aria-pressed", String(invitationSong.muted));
};

const shipWheel = document.querySelector(".ship-wheel");
const TURN_TO_OPEN = 180; // degrees the wheel must be turned, in either direction
let wheelAngle = 0;
let wheelPointer = null;
let lastPointerAngle = null;
let invitationOpened = false;

const startSong = () => {
  if (!invitationSong) return;
  invitationSong.volume = 0.55;
  // Phones may only allow sound once the finger lifts, so retry until it starts.
  const retryEvents = ["pointerup", "touchend", "click", "keydown"];
  const stopRetrying = () => retryEvents.forEach((name) => document.removeEventListener(name, tryPlay));
  const tryPlay = () => {
    if (!invitationSong.paused) { stopRetrying(); return; }
    invitationSong.play().then(() => { stopRetrying(); updateSoundToggle(); }).catch(updateSoundToggle);
  };
  retryEvents.forEach((name) => document.addEventListener(name, tryPlay));
  tryPlay();
};

const openInvitation = () => {
  if (invitationOpened || !heroMedia || !openingCover) return;
  invitationOpened = true;
  openInvitationButton.classList.remove("is-turning");
  if (shipWheel) shipWheel.style.transform = `rotate(${wheelAngle + (wheelAngle < 0 ? -120 : 120)}deg) scale(.82)`;
  heroMedia.classList.add("is-open");
  openingCover.setAttribute("aria-hidden", "true");
  document.querySelector("#heroReveal")?.setAttribute("aria-hidden", "false");
  startSong();
  window.setTimeout(() => {
    openingCover.remove();
    experience?.classList.add("is-open");
    invitationShell?.classList.add("is-open");
    document.querySelector(".hero-copy h1")?.focus({ preventScroll: true });
  }, 850);
};

const setWheelAngle = (angle) => {
  wheelAngle = angle;
  if (shipWheel) shipWheel.style.transform = `rotate(${angle}deg)`;
  if (Math.abs(angle) >= TURN_TO_OPEN) openInvitation();
};

const getPointerAngle = (event) => {
  const box = shipWheel.getBoundingClientRect();
  const x = event.clientX - (box.left + box.width / 2);
  const y = event.clientY - (box.top + box.height / 2);
  // Too close to the hub for a steady angle.
  return Math.hypot(x, y) < 14 ? null : (Math.atan2(y, x) * 180) / Math.PI;
};

openInvitationButton?.addEventListener("pointerdown", (event) => {
  if (invitationOpened || wheelPointer !== null || event.button !== 0) return;
  wheelPointer = event.pointerId;
  lastPointerAngle = getPointerAngle(event);
  openInvitationButton.setPointerCapture(event.pointerId);
  openInvitationButton.classList.add("is-turning");
});

openInvitationButton?.addEventListener("pointermove", (event) => {
  if (invitationOpened || event.pointerId !== wheelPointer) return;
  const angle = getPointerAngle(event);
  if (angle !== null && lastPointerAngle !== null) {
    const change = ((angle - lastPointerAngle + 540) % 360) - 180;
    setWheelAngle(wheelAngle + change);
  }
  lastPointerAngle = angle;
});

const releaseWheel = (event) => {
  if (event.pointerId !== wheelPointer) return;
  wheelPointer = null;
  lastPointerAngle = null;
  if (invitationOpened) return;
  openInvitationButton.classList.remove("is-turning");
  setWheelAngle(0); // not turned far enough: swing back
};
openInvitationButton?.addEventListener("pointerup", releaseWheel);
openInvitationButton?.addEventListener("pointercancel", releaseWheel);

// Keyboard: arrow keys turn the wheel; Enter or Space opens it. Taps and mouse clicks do nothing.
openInvitationButton?.addEventListener("keydown", (event) => {
  const step = { ArrowRight: 30, ArrowDown: 30, ArrowLeft: -30, ArrowUp: -30 }[event.key];
  if (!step || invitationOpened) return;
  event.preventDefault();
  setWheelAngle(wheelAngle + step);
});
openInvitationButton?.addEventListener("click", (event) => {
  if (event.detail === 0) openInvitation();
});

soundToggle?.addEventListener("click", () => {
  if (!invitationSong) return;
  if (invitationSong.paused) {
    invitationSong.muted = false;
    invitationSong.play().then(updateSoundToggle).catch(updateSoundToggle);
    return;
  }
  invitationSong.muted = !invitationSong.muted;
  updateSoundToggle();
});

invitationSong?.addEventListener("play", updateSoundToggle);
invitationSong?.addEventListener("pause", updateSoundToggle);
invitationSong?.addEventListener("volumechange", updateSoundToggle);

setActiveSection("welcome");

const weddingCountdown = document.querySelector("#weddingCountdown");
if (weddingCountdown) {
  const targetTime = Date.parse(weddingCountdown.dataset.target);
  const countdownFields = {
    days: document.querySelector("#countdownDays"),
    hours: document.querySelector("#countdownHours"),
    minutes: document.querySelector("#countdownMinutes"),
    seconds: document.querySelector("#countdownSeconds"),
  };
  const updateCountdown = () => {
    const remaining = Math.max(0, targetTime - Date.now());
    const days = Math.floor(remaining / 86_400_000);
    const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
    const minutes = Math.floor((remaining % 3_600_000) / 60_000);
    const seconds = Math.floor((remaining % 60_000) / 1_000);
    countdownFields.days.textContent = String(days).padStart(2, "0");
    countdownFields.hours.textContent = String(hours).padStart(2, "0");
    countdownFields.minutes.textContent = String(minutes).padStart(2, "0");
    countdownFields.seconds.textContent = String(seconds).padStart(2, "0");
    if (remaining === 0) {
      document.querySelector(".countdown-panel .eyebrow").textContent = "The celebration is underway";
    }
  };
  updateCountdown();
  window.setInterval(updateCountdown, 1_000);
}

const petalLayer = document.querySelector("#petalLayer");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let lastPetalBurst = 0;
let lastPetalScrollTop = 0;

scrollRegion.addEventListener("scroll", () => {
  if (!petalLayer || !invitationShell.classList.contains("is-open") || prefersReducedMotion) return;
  const currentScrollTop = scrollRegion.scrollTop;
  if (Math.abs(currentScrollTop - lastPetalScrollTop) < 72) return;

  const now = performance.now();
  if (now - lastPetalBurst < 460) return;
  lastPetalBurst = now;
  lastPetalScrollTop = currentScrollTop;

  const dropDistance = petalLayer.clientHeight + 48;
  for (let index = 0; index < 8; index += 1) {
    const petal = document.createElement("span");
    petal.className = "gold-petal";
    petal.style.left = `${4 + Math.random() * 92}%`;
    petal.style.setProperty("--petal-drop", `${dropDistance}px`);
    petal.style.setProperty("--petal-drift", `${Math.round(Math.random() * 180 - 90)}px`);
    petal.style.setProperty("--petal-spin", `${Math.round(Math.random() * 720 - 360)}deg`);
    petal.style.setProperty("--petal-scale", (0.7 + Math.random() * 0.7).toFixed(2));
    petal.style.setProperty("--fall-time", `${(1.8 + Math.random() * 0.9).toFixed(2)}s`);
    petal.style.setProperty("--fall-delay", `${Math.round(Math.random() * 220)}ms`);
    petal.addEventListener("animationend", () => petal.remove(), { once: true });
    petalLayer.append(petal);
  }
});
