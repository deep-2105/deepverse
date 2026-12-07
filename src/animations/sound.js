/**
 * Adaptive WebAudio ambient + cinematic SFX engine. No asset files; everything
 * is procedurally synthesised (original/royalty-free). A control cluster gives
 * a Mute button, Ambient toggle, Effects toggle and a Volume slider. SFX use a
 * StereoPanner so each event sounds from its on-screen direction. Unlocks on
 * first gesture per autoplay rules.
 */
let SFX = null;
const lastSfx = new Map();

export function initSound() {
  const cluster = document.createElement("div");
  cluster.className = "sound-cluster";
  cluster.innerHTML = `
    <button class="sound-toggle" aria-label="Toggle sound" aria-pressed="false" aria-expanded="false" aria-controls="deepverse-sound-panel"><div class="bars"><i></i><i></i><i></i><i></i></div></button>
    <div class="sound-panel" id="deepverse-sound-panel">
      <label class="sp-row"><span>Ambient</span><input type="checkbox" data-amb checked></label>
      <label class="sp-row"><span>Effects</span><input type="checkbox" data-fx checked></label>
      <label class="sp-row"><span>Volume</span><input type="range" data-vol min="0" max="100" value="60"></label>
    </div>`;
  document.body.appendChild(cluster);
  const btn = cluster.querySelector(".sound-toggle");
  const ambBox = cluster.querySelector("[data-amb]");
  const fxBox = cluster.querySelector("[data-fx]");
  const vol = cluster.querySelector("[data-vol]");
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  let ctx, master, ambGain, sfxGain, on = false, shimmerTimer, windTimer, removeUiSounds = () => {};
  const saved = (() => { try { return JSON.parse(localStorage.getItem("deepverse-sound")) || {}; } catch { return {}; } })();
  let muted = true;
  let ambOn = typeof saved.ambOn === "boolean" ? saved.ambOn : false;
  let fxOn = typeof saved.fxOn === "boolean" ? saved.fxOn : true;
  const savedLevel = Number(saved.level);
  let level = Number.isFinite(savedLevel) ? Math.min(1, Math.max(0, savedLevel)) : 0.6;
  ambBox.checked = ambOn;
  fxBox.checked = fxOn;
  vol.value = Math.round(level * 100);

  function savePreference() {
    try { localStorage.setItem("deepverse-sound", JSON.stringify({ ambOn, fxOn, level, on })); } catch {}
  }

  function build() {
    ctx = new AudioContextClass();
    master = ctx.createGain(); master.gain.value = level; master.connect(ctx.destination);
    ambGain = ctx.createGain(); ambGain.gain.value = 0; ambGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
    SFX = makeSfx(ctx, sfxGain, () => muted || !fxOn);
    removeUiSounds = wireUiSounds();
  }
  function shimmer() { if (!on || !ambOn) return; clearTimeout(shimmerTimer); const o=ctx.createOscillator(),g=ctx.createGain(); o.type="sine"; o.frequency.value=660+Math.random()*660; g.gain.value=0; o.connect(g).connect(ambGain); const t=ctx.currentTime; g.gain.linearRampToValueAtTime(.05,t+.4); g.gain.linearRampToValueAtTime(0,t+2.4); o.start(t); o.stop(t+2.5); shimmerTimer=setTimeout(shimmer,3000+Math.random()*4000); }
  function wind() { if (!on || !ambOn || muted) return; clearTimeout(windTimer); SFX && SFX.wind(); windTimer = setTimeout(wind, 8000 + Math.random() * 12000); }

  btn.addEventListener("click", () => {
    if (!AudioContextClass) {
      btn.disabled = true;
      btn.setAttribute("aria-label", "Sound is not supported in this browser");
      return;
    }
    if (!ctx) {
      try {
        build();
      } catch {
        btn.disabled = true;
        btn.setAttribute("aria-label", "Sound could not be initialized");
        return;
      }
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {
        btn.classList.remove("is-on");
        cluster.classList.remove("is-open");
        on = false;
        muted = true;
        savePreference();
      });
    }
    on = !on; muted = !on; btn.classList.toggle("is-on", on); cluster.classList.toggle("is-open", on); btn.setAttribute("aria-pressed", String(on)); btn.setAttribute("aria-expanded", String(on)); savePreference();
    if (on) SFX?.startup();
    ambGain.gain.linearRampToValueAtTime(on && ambOn ? 0.5 : 0, ctx.currentTime + 1.0);
    if (on && ambOn) {
      shimmer();
      wind();
    } else {
      clearTimeout(shimmerTimer);
      clearTimeout(windTimer);
    }
  });
  ambBox.disabled = false;
  ambBox.addEventListener("change", () => {
    ambOn = ambBox.checked;
    savePreference();
    if (!ctx || !on) return;
    ambGain.gain.cancelScheduledValues(ctx.currentTime);
    ambGain.gain.linearRampToValueAtTime(ambOn ? 0.5 : 0, ctx.currentTime + 0.8);
    if (ambOn) {
      shimmer();
      wind();
    } else {
      clearTimeout(shimmerTimer);
      clearTimeout(windTimer);
    }
  });
  fxBox.addEventListener("change", () => { fxOn = fxBox.checked; savePreference(); });
  vol.addEventListener("input", () => {
    level = Math.min(1, Math.max(0, Number(vol.value) / 100));
    savePreference();
    if (!ctx || !master) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(level, ctx.currentTime, 0.04);
  });

  return () => {
    clearTimeout(shimmerTimer); clearTimeout(windTimer); removeUiSounds();
    if (ctx && ctx.state !== "closed") ctx.close();
    SFX = null;
  };
}

function makeSfx(ctx, bus, isMuted) {
  const out = (node, pan = 0) => { if (!pan) return node.connect(bus); const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p).connect(bus); return p; };
  const tone = (freq, dur, type = "sine", vol = 0.12, slideTo, pan = 0) => {
    if (isMuted()) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; const t = ctx.currentTime;
    o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); out(g, pan); o.start(t); o.stop(t + dur + 0.02);
  };
  const noise = (dur, vol = 0.08, pan = 0) => {
    if (isMuted()) return; const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random()*2-1)*(1-i/d.length); const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.value = vol; s.connect(g); out(g, pan); s.start();
  };
  return {
    hover: () => tone(880, .08, "sine", .04, 1320), click: () => tone(440, .12, "triangle", .1, 660),
    sparkle: (p) => { tone(1200, .18, "sine", .06, 2400, p); setTimeout(()=>tone(1800,.12,"sine",.04,0,p),60); },
    portal: (p) => tone(120, .7, "sawtooth", .08, 900, p), whoosh: (p) => { noise(.5,.06,p); tone(300,.5,"sawtooth",.04,80,p); },
    thunder: () => noise(.9, .12), owl: (p) => { tone(520,.18,"sine",.07,380,p); setTimeout(()=>tone(480,.22,"sine",.06,340,p),200); },
    ravens: (p) => { [0,120,260,400].forEach(d=>setTimeout(()=>tone(900,.06,"square",.03,600,p),d)); },
    success: () => [523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.25,"triangle",.08),i*90)),
    download: () => [392,523].forEach((f,i)=>setTimeout(()=>tone(f,.2,"sine",.08),i*100)),
    startup: () => [330,494,659,880].forEach((f,i)=>setTimeout(()=>tone(f,.4,"triangle",.07),i*110)),
    swoosh: (p) => noise(.4, .05, p), wings: (p) => [0,120,240].forEach(d=>setTimeout(()=>noise(.12,.03,p),d)),
    dragon: (p) => tone(70, 1.1, "sawtooth", .07, 48, p), chime: (p) => [880,1320,1760].forEach((f,i)=>setTimeout(()=>tone(f,.3,"sine",.04,0,p),i*70)),
    comet: (p) => { tone(1600,.5,"sine",.05,200,p); noise(.4,.04,p); }, page: (p) => noise(.18,.03,p),
    lantern: (p) => tone(700,.4,"sine",.03,900,p), wind: () => noise(1.6,.05),
  };
}

export function sfx(name, pan = 0) {
  try {
    if (!SFX || !SFX[name]) return;
    const now = performance.now();
    if (now - (lastSfx.get(name) || 0) < 120) return;
    lastSfx.set(name, now);
    SFX[name](pan);
  } catch {}
}

function wireUiSounds() {
  const removers = [];
  const add = (el, type, handler) => {
    el.addEventListener(type, handler, { passive: type === "pointerenter" });
    removers.push(() => el.removeEventListener(type, handler));
  };
  document.querySelectorAll(".btn, .nav-link, .ecard, .eprow__nav button").forEach((el) => {
    add(el, "pointerenter", () => sfx("hover")); add(el, "click", () => sfx("click"));
  });
  document.querySelectorAll("[data-resume]").forEach((b) => add(b, "click", () => sfx("download")));
  document.querySelectorAll(".ecard[data-nav]").forEach((c) => add(c, "click", () => sfx("portal")));
  return () => removers.forEach((remove) => remove());
}
