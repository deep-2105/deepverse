import { icon } from "../utils/svg.js";
import { profile } from "../utils/data.js";

export default function Contact() {
  const links = [
    { icon: "mail", label: profile.email, sub: "Email", href: `mailto:${profile.email}` },
    { icon: "phone", label: profile.phone, sub: "Phone", href: `tel:${profile.phone.replace(/[^+\d]/g, "")}` },
    { icon: "map", label: profile.location, sub: "Location", href: "#contact" },
  ]
    .map(
      (l) => `
      <a class="contact__link" href="${l.href}">
        ${icon(l.icon)}
        <div><b>${l.label}</b><span>${l.sub}</span></div>
      </a>`
    )
    .join("");

  return `
  <aside class="lumos glass" id="lumos" aria-label="Lumos assistant">
    <span class="eyebrow">Lumos</span><p data-lumos-output role="status" aria-live="polite" aria-atomic="true">Ask about Deep Sharma or the project archive.</p>
    <form><input aria-label="Ask Lumos" placeholder="Ask Lumos" maxlength="160" autocomplete="off" enterkeyhint="send" /><button class="btn btn--ghost" type="submit">Ask</button></form>
  </aside>
  <section class="section contact" id="contact">
    <div class="section-head">
      <span class="eyebrow">The Final Act</span>
      <h2 class="section-title gold-text">Summon Me</h2>
      <p class="section-sub">Have a story worth telling? Let's build something cinematic together.</p>
    </div>

    <div class="contact__grid">
      <div class="contact__intro reveal">
        <p>Send an owl, a signal, or a message in a bottle — I read them all and reply within a day.</p>
        <div class="contact__links">${links}</div>
      </div>

      <form class="form glass reveal" id="contact-form" novalidate>
        <div>
          <label for="cf-name">Your Name</label>
          <input id="cf-name" name="name" type="text" placeholder="Your name" autocomplete="name" maxlength="80" required />
        </div>
        <div>
          <label for="cf-email">Your Email</label>
          <input id="cf-email" name="email" type="email" placeholder="you@realm.dev" autocomplete="email" inputmode="email" maxlength="254" required />
        </div>
        <div>
          <label for="cf-msg">The Message</label>
          <textarea id="cf-msg" name="message" placeholder="Tell me about your quest..." maxlength="3000" required></textarea>
        </div>
        <button type="submit" class="btn btn--gold">✦ Send the Owl</button>
        <p class="form__note" id="cf-note" role="status" aria-live="polite" aria-atomic="true">Encrypted by moonlight. No spam, ever.</p>
      </form>
    </div>
  </section>`;
}
