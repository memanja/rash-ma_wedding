(function () {
  "use strict";

  const cfg = window.WEDDING_CONFIG || {};
  const groom = (cfg.couple || {}).groom || {};
  const bride = (cfg.couple || {}).bride || {};
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const TBA = "To be announced";
  const HOUR = 3600000;
  const groomInitial = (groom.firstName || "").charAt(0);
  const brideInitial = (bride.firstName || "").charAt(0);
  const coupleNames = `${groom.firstName || ""} & ${bride.firstName || ""}`;
  const initials = `${groomInitial} & ${brideInitial}`;
  const guest = (new URLSearchParams(window.location.search).get("to") || "").replace(/\s+/g, " ").trim().slice(0, 40);

  const $ = (selector) => document.querySelector(selector);
  const clamp01 = (value) => Math.min(1, Math.max(0, value));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function httpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function parseDay(isoDay) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDay || "");
    return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])) : null;
  }

  function formatDay(date, timeZone) {
    return new Intl.DateTimeFormat("en-IN", {
      weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone,
    }).format(date);
  }

  function hideSection(id) {
    $("#" + id).hidden = true;
    const link = $(`.nav-links a[href="#${id}"]`);
    if (link) link.remove();
  }

  function downloadIcs(title, start, end, allDay, location) {
    const stamp = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const escape = (text) => String(text).replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding Invitation//EN",
      "BEGIN:VEVENT",
      `UID:${Date.now()}-${Math.random().toString(36).slice(2)}@wedding-invitation`,
      `DTSTAMP:${stamp(new Date())}`,
      allDay ? `DTSTART;VALUE=DATE:${stamp(start).slice(0, 8)}` : `DTSTART:${stamp(start)}`,
      allDay ? `DTEND;VALUE=DATE:${stamp(end).slice(0, 8)}` : `DTEND:${stamp(end)}`,
      `SUMMARY:${escape(title)}`,
      location ? `LOCATION:${escape(location)}` : "",
      "END:VEVENT",
      "END:VCALENDAR",
    ].filter(Boolean);
    const link = el("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
    link.download = "wedding.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  /* ---------- Intro: envelope and card ---------- */
  function setupIntro(playMusic, shower) {
    const intro = $("#intro");
    const env = $("#env");
    const timers = [];
    let opened = false;
    let entered = false;

    $("#introKn").textContent = cfg.invocation || "";
    $("#doorL").textContent = groomInitial;
    $("#doorR").textContent = brideInitial;
    $("#sealMono").textContent = `${groomInitial}&${brideInitial}`;
    if (guest) {
      $("#introFor").textContent = `For ${guest}`;
      $("#introFor").hidden = false;
    }

    const enter = () => {
      if (entered) return;
      entered = true;
      timers.forEach(clearTimeout);
      window.scrollTo({ top: 0, behavior: "instant" });
      intro.classList.add("is-done");
      document.body.classList.replace("locked", "entered");
      document.querySelectorAll("[inert]").forEach((node) => node.removeAttribute("inert"));
      setTimeout(() => {
        intro.remove();
        $("#top").focus({ preventScroll: true });
      }, reduceMotion ? 0 : 900);
    };

    const open = () => {
      if (opened) return;
      opened = true;
      playMusic();
      if (reduceMotion) return enter();
      intro.classList.add("is-open");
      timers.push(
        setTimeout(() => intro.classList.add("is-out"), 1000),
        setTimeout(() => intro.classList.add("is-free"), 1900),
        setTimeout(() => intro.classList.add("is-unfold"), 2700),
        setTimeout(() => {
          enter();
          shower(window.innerWidth / 2, window.innerHeight / 2, 70);
        }, 4900)
      );
    };

    env.addEventListener("click", open);
    $("#skip").addEventListener("click", () => {
      if (!opened) playMusic();
      opened = true;
      enter();
    });

    if (finePointer && !reduceMotion) {
      intro.addEventListener("pointermove", (event) => {
        if (opened) return;
        env.style.setProperty("--ry", `${((event.clientX / window.innerWidth) - 0.5) * 16}deg`);
        env.style.setProperty("--rx", `${(0.5 - (event.clientY / window.innerHeight)) * 12}deg`);
      });
    }
  }

  /* ---------- Hero ---------- */
  function renderHero() {
    document.title = `${groom.firstName || ""} weds ${bride.firstName || ""} | Wedding Invitation`;
    $("#navMono").textContent = initials;
    $("#invocation").textContent = cfg.invocation || "";
    $("#groomFirst").textContent = groom.firstName || "";
    $("#groomSurname").textContent = groom.surname || "";
    $("#brideFirst").textContent = bride.firstName || "";
    $("#brideSurname").textContent = bride.surname || "";
    $("#namesKn").textContent = [groom.kannada, bride.kannada].filter(Boolean).join("  ·  ");
    $("#inviteLine").textContent = cfg.inviteLine || "";

    const families = $("#families");
    [groom.parents, bride.parents].filter(Boolean).forEach((line) => families.append(el("p", "", line)));
    families.hidden = !families.children.length;

    const when = cfg.weddingDate ? new Date(cfg.weddingDate) : null;
    const hasDate = when !== null && !isNaN(when);
    const dateNode = $("#heroDate");
    const cityNode = $("#heroCity");
    dateNode.textContent = hasDate ? formatDay(when, "Asia/Kolkata") : TBA;
    dateNode.classList.toggle("tba", !hasDate);
    cityNode.textContent = cfg.city || TBA;
    cityNode.classList.toggle("tba", !cfg.city);

    if (hasDate) {
      startCountdown(when);
      const save = $("#saveDate");
      save.hidden = false;
      save.addEventListener("click", () => {
        downloadIcs(`Wedding of ${coupleNames}`, when, new Date(when.getTime() + 3 * HOUR), false, cfg.city);
      });
    }

    if (finePointer && !reduceMotion) {
      const hero = $("#top");
      hero.addEventListener("pointermove", (event) => {
        const rect = hero.getBoundingClientRect();
        hero.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        hero.style.setProperty("--my", `${event.clientY - rect.top}px`);
      });
    }
  }

  function startCountdown(when) {
    const box = $("#countdown");
    const nums = ["Days", "Hours", "Mins", "Secs"].map((label) => {
      const cell = el("div", "cd");
      const num = el("b", "", "0");
      cell.append(num, el("span", "", label));
      box.append(cell);
      return num;
    });
    box.hidden = false;

    const tick = () => {
      const left = when - Date.now();
      if (left <= 0) {
        clearInterval(timer);
        box.replaceChildren(el("p", "cd-done", "The celebrations have begun!"));
        return;
      }
      const secs = Math.floor(left / 1000);
      [Math.floor(secs / 86400), Math.floor(secs / 3600) % 24, Math.floor(secs / 60) % 60, secs % 60]
        .forEach((value, i) => { nums[i].textContent = value; });
    };
    const timer = setInterval(tick, 1000);
    tick();
  }

  /* ---------- Two cultures, one love ---------- */
  function renderUnion() {
    const union = cfg.union || {};
    $("#unionKn").textContent = union.kannada || "";
    $("#unionKicker").textContent = union.kicker || "Two cultures,";
    $("#unionTitle").textContent = union.title || "one love.";
    $("#unionLine").textContent = union.line || "";
    $("#ringA").textContent = groom.surname || groom.firstName || "";
    $("#ringB").textContent = bride.surname || bride.firstName || "";
    $("#lensWord").textContent = union.center || "";
  }

  /* ---------- Story ---------- */
  function renderStory() {
    const chapters = cfg.story || [];
    if (!chapters.length) return hideSection("story");

    const list = $("#storyList");
    chapters.forEach((chapter, i) => {
      const item = el("li", "chap");
      const side = el("div", "chap-side");
      const number = el("span", "chap-no", String(i + 1).padStart(2, "0"));
      number.setAttribute("aria-hidden", "true");
      side.append(number);
      if (chapter.when) side.append(el("p", "chap-when", chapter.when));

      const body = el("div", "chap-body");
      body.append(el("h3", "", chapter.title || ""), el("p", "", chapter.text || ""));
      if (chapter.photo) {
        const img = el("img", "chap-photo");
        img.src = chapter.photo;
        img.alt = chapter.title || "";
        img.loading = "lazy";
        img.addEventListener("error", () => img.remove());
        body.append(img);
      }
      item.append(side, body);
      list.append(item);
    });
  }

  /* ---------- Album ---------- */
  function renderAlbum() {
    const photos = cfg.photos || [];
    if (!photos.length) return hideSection("album");

    const deck = $("#deck");
    const total = photos.length;
    let top = 0;
    let busy = false;
    let drag = null;

    const placeholder = () => {
      const box = el("div", "ph");
      box.append(el("b", "", initials), el("span", "", "Photo coming soon"));
      return box;
    };

    const cards = photos.map((photo, i) => {
      const card = el("figure", "card");
      const frame = el("div", "card-frame");
      if (photo.src) {
        const img = el("img");
        img.src = photo.src;
        img.alt = photo.caption || "Photo of the couple";
        img.draggable = false;
        img.addEventListener("error", () => {
          frame.replaceChildren(placeholder());
          card.dataset.missing = "1";
        });
        frame.append(img);
      } else {
        frame.append(placeholder());
        card.dataset.missing = "1";
      }
      const caption = el("figcaption", "", photo.caption || "");
      if (photo.year) caption.append(el("span", "", photo.year));
      card.append(frame, caption);
      card.dataset.tilt = ((i * 37) % 9) - 4;
      deck.append(card);
      return card;
    });

    const layout = () => {
      cards.forEach((card, i) => {
        const depth = (i - top + total) % total;
        card.style.setProperty("--depth", Math.min(depth, 3));
        card.style.setProperty("--t", depth ? `${card.dataset.tilt}deg` : "0deg");
        card.style.setProperty("--o", depth > 3 ? 0 : 1);
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
        card.style.zIndex = total - depth;
        card.setAttribute("aria-hidden", String(depth !== 0));
      });
      $("#deckCount").textContent = `${top + 1} / ${total}`;
    };

    const next = (direction) => {
      if (busy || total < 2) return;
      const card = cards[top];
      busy = true;
      card.style.setProperty("--dir", direction);
      card.classList.add("fly");
      setTimeout(() => {
        top = (top + 1) % total;
        card.style.removeProperty("--dx");
        card.classList.remove("fly");
        layout();
        busy = false;
      }, reduceMotion ? 0 : 380);
    };

    const prev = () => {
      if (busy || total < 2) return;
      top = (top - 1 + total) % total;
      layout();
    };

    const enlarge = () => {
      if (cards[top].dataset.missing) return next(1);
      const photo = photos[top];
      $("#lightboxImg").src = photo.src;
      $("#lightboxImg").alt = photo.caption || "Photo of the couple";
      $("#lightboxCap").textContent = [photo.caption, photo.year].filter(Boolean).join(" · ");
      $("#lightbox").showModal();
    };

    deck.addEventListener("pointerdown", (event) => {
      const card = cards[top];
      if (busy || !card.contains(event.target)) return;
      drag = { startX: event.clientX, dx: 0, card };
      card.setPointerCapture(event.pointerId);
    });
    deck.addEventListener("pointermove", (event) => {
      if (!drag) return;
      drag.dx = event.clientX - drag.startX;
      if (Math.abs(drag.dx) > 6) drag.card.classList.add("dragging");
      drag.card.style.setProperty("--dx", `${drag.dx}px`);
      drag.card.style.setProperty("--t", `${drag.dx / 20}deg`);
    });
    const release = (event) => {
      if (!drag) return;
      const { card, dx } = drag;
      drag = null;
      card.classList.remove("dragging");
      if (Math.abs(dx) > 90) return next(Math.sign(dx));
      card.style.removeProperty("--dx");
      card.style.setProperty("--t", "0deg");
      if (Math.abs(dx) < 6 && event.type === "pointerup") enlarge();
    };
    deck.addEventListener("pointerup", release);
    deck.addEventListener("pointercancel", release);

    if (finePointer && !reduceMotion) {
      deck.addEventListener("pointermove", (event) => {
        if (drag || busy) return;
        const rect = deck.getBoundingClientRect();
        cards[top].style.setProperty("--ry", `${((event.clientX - rect.left) / rect.width - 0.5) * 14}deg`);
        cards[top].style.setProperty("--rx", `${(0.5 - (event.clientY - rect.top) / rect.height) * 10}deg`);
      });
      deck.addEventListener("pointerleave", () => {
        cards[top].style.removeProperty("--rx");
        cards[top].style.removeProperty("--ry");
      });
    }

    deck.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") next(1);
      else if (event.key === "ArrowLeft") prev();
      else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        enlarge();
      }
    });
    $("#deckNext").addEventListener("click", () => next(1));
    $("#deckPrev").addEventListener("click", prev);

    const lightbox = $("#lightbox");
    $("#lightboxClose").addEventListener("click", () => lightbox.close());
    lightbox.addEventListener("click", (event) => { if (event.target === lightbox) lightbox.close(); });

    layout();
  }

  /* ---------- Quiz ---------- */
  function renderQuiz(shower) {
    const questions = (cfg.quiz || []).filter((q) => q && q.question && ["groom", "bride", "both"].includes(q.answer));
    if (!questions.length) return hideSection("game");

    const names = { groom: groom.firstName || "Groom", bride: bride.firstName || "Bride" };
    const step = $("#quizStep");
    const text = $("#quizQ");
    const note = $("#quizNote");
    const next = $("#quizNext");
    const options = [...document.querySelectorAll(".quiz-opt")];
    let index = 0;
    let score = 0;

    const show = () => {
      const done = index >= questions.length;
      $("#quizOpts").hidden = done;
      next.hidden = !done;
      options.forEach((option) => {
        option.disabled = false;
        option.classList.remove("right", "wrong");
      });
      if (done) {
        step.textContent = "Your score";
        text.textContent = `${score} of ${questions.length}`;
        note.textContent = score === questions.length ? "Perfect. You know them well."
          : score * 2 >= questions.length ? "Not bad at all."
          : "Come to the wedding and get to know them better.";
        next.textContent = "Play again";
      } else {
        step.textContent = `${index + 1} / ${questions.length}`;
        text.textContent = questions[index].question;
        note.textContent = "";
      }
    };

    options.forEach((option) => {
      option.textContent = names[option.dataset.pick];
      option.addEventListener("click", () => {
        const answer = questions[index].answer;
        const correct = answer === "both" || answer === option.dataset.pick;
        options.forEach((other) => {
          other.disabled = true;
          other.classList.toggle("right", answer === "both" || answer === other.dataset.pick);
        });
        option.classList.toggle("wrong", !correct);
        note.textContent = answer === "both" ? "Both of them, actually."
          : correct ? `Yes, ${names[answer]}.`
          : `Not quite. It was ${names[answer]}.`;
        if (correct) {
          score += 1;
          const rect = option.getBoundingClientRect();
          shower(rect.left + rect.width / 2, rect.top, 16);
        }
        next.textContent = index === questions.length - 1 ? "See your score" : "Next question";
        next.hidden = false;
        next.focus({ preventScroll: true });
      });
    });

    next.addEventListener("click", () => {
      if (index >= questions.length) {
        index = 0;
        score = 0;
      } else {
        index += 1;
      }
      show();
      (next.hidden ? options[0] : next).focus({ preventScroll: true });
    });

    show();
  }

  /* ---------- Events ---------- */
  function renderEvents() {
    const events = cfg.events || [];
    if (!events.length) return hideSection("events");

    const list = $("#eventsList");
    events.forEach((event, i) => {
      const row = el("li", "ev reveal");
      row.style.setProperty("--d", `${i * 0.08}s`);

      const main = el("div");
      if (event.kannada) main.append(el("p", "kn ev-kn", event.kannada));
      main.append(el("h3", "", event.name || ""));
      if (event.about) main.append(el("p", "ev-about", event.about));

      const day = parseDay(event.date);
      const place = [event.venue, event.address].filter(Boolean).join(", ");
      const facts = el("dl", "ev-facts");
      const addFact = (label, value) => {
        const group = el("div");
        group.append(el("dt", "", label), el("dd", value ? "" : "tba", value || TBA));
        facts.append(group);
      };
      addFact("When", [day ? formatDay(day, "UTC") : "", event.time].filter(Boolean).join(" · "));
      addFact("Where", place);

      const actions = el("div", "ev-actions");
      if (day) {
        const save = el("button", "btn btn-sm", "Add to calendar");
        save.type = "button";
        save.addEventListener("click", () => {
          downloadIcs(`${event.name || "Wedding"}: ${coupleNames}`, day, new Date(day.getTime() + 24 * HOUR), true, place);
        });
        actions.append(save);
      }
      const map = httpUrl(event.mapUrl);
      if (map) {
        const link = el("a", "btn btn-ghost btn-sm", "Open map");
        link.href = map;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        actions.append(link);
      }

      const number = el("span", "ev-no", String(i + 1).padStart(2, "0"));
      number.setAttribute("aria-hidden", "true");
      row.append(number, main, facts, actions);
      list.append(row);
    });
  }

  /* ---------- RSVP ---------- */
  function renderRsvp(shower) {
    const rsvp = cfg.rsvp || {};
    const number = String(rsvp.whatsappNumber || "").replace(/\D/g, "");
    const form = $("#rsvpForm");
    $("#rsvpNote").textContent = rsvp.note || "";
    form.elements.name.value = guest;

    if (!number) {
      form.hidden = true;
      $("#rsvpSoon").hidden = false;
      return;
    }

    let guests = 2;
    const setGuests = (value) => {
      guests = Math.min(10, Math.max(1, value));
      $("#guestsOut").textContent = guests;
    };
    $("#guestsMinus").addEventListener("click", () => setGuests(guests - 1));
    $("#guestsPlus").addEventListener("click", () => setGuests(guests + 1));
    form.addEventListener("change", () => {
      $("#guestsField").hidden = new FormData(form).get("attending") !== "yes";
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const note = String(data.get("note") || "").trim();
      const answer = data.get("attending") === "yes"
        ? `We will be there with joy. Guests: ${guests}.`
        : "Sadly we will not be able to make it, but our blessings are with you.";
      const message = [`Namaskara! This is ${name}.`, answer, note].filter(Boolean).join("\n");
      if (data.get("attending") === "yes") {
        const rect = form.querySelector("[type=submit]").getBoundingClientRect();
        shower(rect.left + rect.width / 2, rect.top, 40);
      }
      window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
    });
  }

  /* ---------- Blessings ---------- */
  function setupBlessing(shower) {
    const button = $("#blessBtn");
    const note = $("#blessNote");
    let count = 0;
    let timer = 0;

    const toss = () => {
      const rect = button.getBoundingClientRect();
      shower(rect.left + rect.width / 2, rect.top + rect.height / 2, 14);
      count += 1;
      note.textContent = `${count} ${count === 1 ? "blessing" : "blessings"} showered`;
    };
    const stop = () => {
      clearInterval(timer);
      timer = 0;
      button.classList.remove("held");
    };

    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || timer) return;
      button.classList.add("held");
      toss();
      timer = setInterval(toss, 140);
    });
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((type) => button.addEventListener(type, stop));
    // Keyboard activation has no pointerdown, so it tosses once per press.
    button.addEventListener("click", (event) => { if (event.detail === 0) toss(); });
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  /* ---------- Footer ---------- */
  function renderFooter() {
    $("#footerNames").textContent = coupleNames;
    $("#footerFamilies").textContent = `With love, the ${groom.surname || ""} and ${bride.surname || ""} families`;
    $("#replay").addEventListener("click", () => window.location.reload());

    if (cfg.hashtag) {
      const copy = $("#copyTag");
      copy.textContent = cfg.hashtag;
      copy.hidden = false;
      copy.setAttribute("aria-label", `Copy hashtag ${cfg.hashtag}`);
      copy.addEventListener("click", () => {
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(cfg.hashtag).then(() => {
          copy.textContent = "Copied";
          setTimeout(() => { copy.textContent = cfg.hashtag; }, 1500);
        }).catch(() => {});
      });
    }
  }

  /* ---------- Theme and music ---------- */
  function setupTheme() {
    const root = document.documentElement;
    root.dataset.theme = cfg.theme === "light" ? "light" : "dark";
    $("#themeBtn").addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    });
  }

  function setupMusic() {
    if (!cfg.music) return () => {};
    const audio = new Audio(cfg.music);
    audio.loop = true;
    const button = $("#musicBtn");
    button.hidden = false;
    const play = () => audio.play().catch(() => {});
    const sync = () => button.setAttribute("aria-pressed", String(!audio.paused));
    audio.addEventListener("play", sync);
    audio.addEventListener("pause", sync);
    button.addEventListener("click", () => (audio.paused ? play() : audio.pause()));
    return play;
  }

  /* ---------- Akshata shower ---------- */
  function setupShower() {
    if (reduceMotion) return () => {};

    const canvas = el("canvas", "shower");
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    let grains = [];
    let running = false;
    let last = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    window.addEventListener("resize", resize);
    resize();

    const frame = (now) => {
      const dt = Math.min((now - last) / 16.7, 3);
      last = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      grains = grains.filter((grain) => grain.life > 0 && grain.y < window.innerHeight + 20);
      grains.forEach((grain) => {
        grain.vy += 0.16 * dt;
        grain.vx *= 0.99;
        grain.x += grain.vx * dt;
        grain.y += grain.vy * dt;
        grain.spin += grain.turn * dt;
        grain.life -= dt;
        ctx.globalAlpha = grain.alpha * clamp01(grain.life / 30);
        ctx.fillStyle = grain.color;
        ctx.beginPath();
        ctx.ellipse(grain.x, grain.y, grain.size, grain.size * 0.38, grain.spin, 0, Math.PI * 2);
        ctx.fill();
      });
      running = grains.length > 0;
      if (running) requestAnimationFrame(frame);
    };

    return (x, y, count) => {
      const color = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
        const speed = 3 + Math.random() * 7;
        grains.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          spin: Math.random() * Math.PI,
          turn: (Math.random() - 0.5) * 0.3,
          size: 2.5 + Math.random() * 2.5,
          alpha: 0.45 + Math.random() * 0.55,
          life: 110 + Math.random() * 70,
          color,
        });
      }
      if (grains.length > 500) grains.splice(0, grains.length - 500);
      if (!running) {
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
      }
    };
  }

  /* ---------- Cursor ring and magnetic buttons ---------- */
  function setupPointer() {
    if (!finePointer || reduceMotion) return;

    const ring = el("div", "cursor");
    ring.setAttribute("aria-hidden", "true");
    document.body.append(ring);
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let moving = false;
    let magnet = null;
    let home = null;

    const follow = () => {
      x += (targetX - x) * 0.22;
      y += (targetY - y) * 0.22;
      ring.style.translate = `${x}px ${y}px`;
      moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.2;
      if (moving) requestAnimationFrame(follow);
    };

    const release = () => {
      if (magnet) magnet.style.translate = "";
      magnet = null;
    };

    window.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!ring.classList.contains("on")) {
        x = targetX;
        y = targetY;
        ring.classList.add("on");
      }
      ring.classList.toggle("big", Boolean(event.target.closest("a, button, label, input, textarea, .card, .env")));
      if (!moving) {
        moving = true;
        requestAnimationFrame(follow);
      }

      const hit = event.target.closest(".btn, .round");
      if (hit !== magnet) {
        release();
        magnet = hit;
        if (hit) {
          // The button may still be easing back, so take its resting centre.
          const rect = hit.getBoundingClientRect();
          const shift = getComputedStyle(hit).translate.split(" ").map((value) => parseFloat(value) || 0);
          home = { x: rect.left + rect.width / 2 - shift[0], y: rect.top + rect.height / 2 - (shift[1] || 0) };
        }
      }
      if (magnet) {
        const pull = (distance) => Math.max(-8, Math.min(8, distance * 0.25));
        magnet.style.translate = `${pull(targetX - home.x)}px ${pull(targetY - home.y)}px`;
      }
    });
    window.addEventListener("scroll", release, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
      ring.classList.remove("on");
      release();
    });
  }

  /* ---------- Scroll ---------- */
  function setupScroll(shower) {
    const nav = $("#nav");
    const progress = $("#progress");
    const union = $("#union");
    let queued = false;
    let joined = false;

    const update = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? clamp01(window.scrollY / max) : 0})`;
      nav.classList.toggle("scrolled", window.scrollY > 40);

      const rect = union.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const raw = reduceMotion || span <= 0 ? 1 : clamp01((-rect.top / span) * 1.3);
      union.style.setProperty("--p", (raw * raw * (3 - 2 * raw)).toFixed(4));

      if (raw >= 0.98 && !joined && document.body.classList.contains("entered")) {
        const rect = $("#lensWord").getBoundingClientRect();
        shower(rect.left + rect.width / 2, rect.top + rect.height / 2, 36);
      }
      if (raw >= 0.98 || raw < 0.5) joined = raw >= 0.98;
    };
    window.addEventListener("scroll", () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", update);
    update();

    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        reveal.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((node) => reveal.observe(node));

    const focus = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle("active", entry.isIntersecting));
    }, { rootMargin: "-25% 0px -25% 0px" });
    document.querySelectorAll(".chap").forEach((node) => focus.observe(node));

    const current = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = nav.querySelector(`a[href="#${entry.target.id}"]`);
        if (link) link.setAttribute("aria-current", String(entry.isIntersecting));
      });
    }, { rootMargin: "-50% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach((section) => current.observe(section));
  }

  history.scrollRestoration = "manual";
  const shower = setupShower();
  setupTheme();
  renderHero();
  renderUnion();
  renderStory();
  renderAlbum();
  renderQuiz(shower);
  renderEvents();
  renderRsvp(shower);
  renderFooter();
  setupBlessing(shower);
  setupScroll(shower);
  setupPointer();
  setupIntro(setupMusic(), shower);
})();
