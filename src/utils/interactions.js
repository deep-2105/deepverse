import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { navItems, profile } from "./data.js";
import { generateResume, atsScore } from "./resume.js";


/**
 * Wires up all interactive behaviour:
 * smooth anchor navigation, scroll-spy active states,
 * episode-row arrows, sticky top bar and the contact form.
 */
export function initInteractions(lenis) {
  smoothAnchors(lenis);
  scrollSpy();
  episodeRowArrows();
  stickyTopbar();
  contactForm();
  episodeNav(lenis);
  resumeButtons();
}

function episodeNav(lenis) {
  document.querySelectorAll(".ecard[data-nav]").forEach((card) => {
    const navigate = () => navigateTo(card.dataset.nav, lenis);
    card.addEventListener("click", navigate);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(); }
    });
  });
}

function navigateTo(id, lenis) {
  const target = document.getElementById(id);
  if (!target) return;
  document.body.style.overflow = "";
  setActive(id);
  history.replaceState(null, "", `#${id}`);
  const rune = document.createElement("span");
  rune.className = "spell-flash";
  rune.textContent = "✦";
  document.body.appendChild(rune);
  window.setTimeout(() => rune.remove(), 500);
  document.documentElement.scrollTop = Math.max(0, target.offsetTop - 10);
}

function resumeButtons() {
  document.querySelectorAll("[data-resume]").forEach((btn) => {
    btn.addEventListener("click", () => generateResume(btn.dataset.resume));
  });

  const meter = document.getElementById("ats-meter");
  const fill = document.getElementById("ats-fill");
  if (meter && fill) {
    const val = document.getElementById("ats-val");
    const score = atsScore();
    ScrollTrigger.create({
      trigger: meter,
      start: "top 85%",
      once: true,
      onEnter: () => {
        gsap.to(fill, { width: `${score}%`, duration: 1.4, ease: "power3.out" });
        const o = { v: 0 };
        gsap.to(o, { v: score, duration: 1.4, ease: "power3.out", onUpdate: () => { if (val) val.textContent = Math.round(o.v) + "%"; } });
      },
    });
  }
}

function smoothAnchors(lenis) {
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      navigateTo(id.slice(1), lenis);
    });
  });
}

function setActive(id) {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.classList.toggle("is-active", el.dataset.nav === id);
  });
}

function scrollSpy() {
  navItems.forEach((n) => {
    const sec = document.getElementById(n.id);
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: "top 45%",
      end: "bottom 45%",
      onToggle: (self) => self.isActive && setActive(n.id),
    });
  });
}

function episodeRowArrows() {
  document.querySelectorAll("[data-scroll]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const track = document.getElementById(btn.dataset.scroll);
      if (!track) return;
      const dir = Number.parseInt(btn.dataset.dir, 10);
      if (!Number.isFinite(dir) || dir === 0) return;
      const amount = Math.max(track.clientWidth * 0.8, 320);
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollBy({ left: dir * amount, behavior: reduceMotion ? "auto" : "smooth" });
    });
  });
}

function stickyTopbar() {
  const topbar = document.getElementById("topbar");
  if (!topbar) return;
  ScrollTrigger.create({
    start: "top -80",
    end: 99999,
    onUpdate: (self) => topbar.classList.toggle("is-stuck", self.scroll() > 80),
  });
}

function contactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const note = document.getElementById("cf-note");
  const fields = {
    name: form.querySelector("#cf-name"),
    email: form.querySelector("#cf-email"),
    message: form.querySelector("#cf-msg"),
  };

  Object.values(fields).forEach((field) => {
    field?.addEventListener("input", () => field.removeAttribute("aria-invalid"));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = (data.get("name") || "").toString().trim();
    const email = (data.get("email") || "").toString().trim();
    const message = (data.get("message") || "").toString().trim();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const invalid = {
      name: !name || name.length > 80,
      email: !validEmail || email.length > 254,
      message: !message || message.length > 3000,
    };
    Object.entries(invalid).forEach(([key, isInvalid]) => {
      if (isInvalid) fields[key]?.setAttribute("aria-invalid", "true");
      else fields[key]?.removeAttribute("aria-invalid");
    });

    if (Object.values(invalid).some(Boolean)) {
      if (note) {
        note.textContent = "Please correct the highlighted fields. Name: up to 80 characters; email: valid and up to 254; message: up to 3,000.";
        note.style.color = "var(--ember)";
      }
      gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1,0.4)" });
      return;
    }

    const subject = encodeURIComponent(`Portfolio enquiry from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nReply email: ${email}\n\n${message}`);
    const mailto = `mailto:${profile.email}?subject=${subject}&body=${body}`;

    if (note) {
      note.textContent = "Your email app is opening with this message ready to send.";
      note.style.color = "var(--gold-200)";
    }

    // A mailto link opens the visitor's email client; it does not send automatically.
    window.location.href = mailto;
    gsap.fromTo(
      form.querySelector("button"),
      { scale: 0.96 },
      { scale: 1, duration: 0.5, ease: "back.out(2)" }
    );
  });
}
