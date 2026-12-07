(function () {
  "use strict";

  const cfg = window.WEDDING_CONFIG || {};
  const groom = (cfg.couple || {}).groom || {};
  const bride = (cfg.couple || {}).bride || {};
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const TBA = "To be announced";
  const HOUR = 3600000;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const HEART_PATH = "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.9 4.5 6.6 4.5c2.1 0 3.9 1.1 5.4 3 1.5-1.9 3.3-3 5.4-3 3.7 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z";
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

  function heartIcon() {
    const svg = document.createElementNS(SVG_NS, "svg");
    const path = document.createElementNS(SVG_NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", HEART_PATH);
    svg.append(path);
    return svg;
  }

  function accentColors() {
    const style = getComputedStyle(document.documentElement);
    return ["--p1", "--p2", "--p3"].map((name) => style.getPropertyValue(name).trim());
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

  /* ---------- Intro: slide to open ---------- */
  function setupIntro(playMusic, confetti) {
    const intro = $("#intro");
    const slide = $("#slide");
    const thumb = $("#slideThumb");
    let opened = false;
    let drag = null;

    $("#introMono").textContent = `${groomInitial}&${brideInitial}`;
    $("#introSub").textContent = `to the wedding of ${coupleNames}`;
    if (guest) {
      $("#introFor").textContent = `Dear ${guest},`;
      $("#introFor").hidden = false;
    }

    const limit = () => Math.max(1, slide.clientWidth - thumb.offsetWidth - 6);
    const move = (x) => {
      slide.style.setProperty("--x", `${x}px`);
      slide.style.setProperty("--p", (x / limit()).toFixed(3));
    };

    const enter = () => {
      if (opened) return;
      opened = true;
      window.scrollTo({ top: 0, behavior: "instant" });
      intro.classList.add("is-done");
      document.body.classList.replace("locked", "entered");
      document.querySelectorAll("[inert]").forEach((node) => node.removeAttribute("inert"));
      confetti(window.innerWidth / 2, window.innerHeight * 0.6, 150, 1.7);
      setTimeout(() => {
        intro.remove();
        $("#top").focus({ preventScroll: true });
      }, reduceMotion ? 0 : 1000);
    };

    const finish = () => {
      playMusic();
      slide.classList.add("auto");
      move(limit());
      setTimeout(enter, reduceMotion ? 0 : 460);
    };

    thumb.addEventListener("pointerdown", (event) => {
      if (opened) return;
      drag = { startX: event.clientX, x: 0, moved: false };
      slide.classList.remove("auto");
      thumb.setPointerCapture(event.pointerId);
    });
    thumb.addEventListener("pointermove", (event) => {
      if (!drag) return;
      const dx = event.clientX - drag.startX;
      if (Math.abs(dx) > 5) drag.moved = true;
      drag.x = Math.min(limit(), Math.max(0, dx));
      move(drag.x);
    });
    const release = (event) => {
      if (!drag) return;
      const { x, moved } = drag;
      drag = null;
      // A plain tap opens too, so nobody gets stuck on the gesture.
      if (x >= limit() * 0.8 || (!moved && event.type === "pointerup")) return finish();
      slide.classList.add("auto");
      move(0);
    };
    thumb.addEventListener("pointerup", release);
    thumb.addEventListener("pointercancel", release);
    // Keyboard activation arrives as a click with no pointer events.
    thumb.addEventListener("click", (event) => { if (event.detail === 0) finish(); });
  }

  /* ---------- Hero ---------- */
  function renderHero() {
    document.title = `${groom.firstName || ""} weds ${bride.firstName || ""} | Wedding Invitation`;
    $("#navMono").textContent = initials;
    $("#invocation").textContent = cfg.invocation || "";
    $("#groomFirst").textContent = groom.firstName || "";
    $("#brideFirst").textContent = bride.firstName || "";
    $("#fullNames").textContent = [groom, bride]
      .map((person) => [person.firstName, person.surname].filter(Boolean).join(" "))
      .filter(Boolean).join("  ·  ");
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

  /* ---------- Two surnames, one ending ---------- */
  function renderUnion() {
    const union = cfg.union || {};
    const tagline = [union.kicker, union.title].filter(Boolean).join(" ");
    $("#unionKn").textContent = union.kannada || "";
    $("#unionLine").textContent = union.line || "";
    $("#ringA").textContent = groom.surname || groom.firstName || "";
    $("#ringB").textContent = bride.surname || bride.firstName || "";
    if (union.quote) {
      $("#unionKicker").textContent = union.kicker || "";
      $("#unionTitle").textContent = union.title || "";
    }

    const quote = $("#unionQuote");
    const sentences = String(union.quote || tagline).match(/[^.!?]+[.!?]*/g) || [];
    sentences.map((sentence) => sentence.trim()).filter(Boolean).forEach((sentence) => {
      const line = el("span", "sent");
      sentence.split(/\s+/).forEach((word) => line.append(el("span", "w", word), " "));
      quote.append(line);
    });
    return [...quote.querySelectorAll(".w")];
  }

  /* ---------- Ticker ---------- */
  function renderTicker() {
    const union = cfg.union || {};
    const items = [cfg.hashtag, "ಶುಭ ವಿವಾಹ", coupleNames, [union.kicker, union.title].filter(Boolean).join(" "), cfg.city].filter(Boolean);
    const track = $("#tickerTrack");
    // Four copies keep the strip wider than any screen; the animation shifts by half.
    for (let copy = 0; copy < 4; copy += 1) {
      items.forEach((text, i) => track.append(el("span", i % 2 ? "dim" : "", text), heartIcon()));
    }
  }

  /* ---------- Story ---------- */
  function renderStory() {
    const chapters = cfg.story || [];
    if (!chapters.length) return hideSection("story");

    const list = $("#storyList");
    chapters.forEach((chapter, i) => {
      const item = el("li", "chap");
      const number = el("span", "chap-no grad", String(i + 1).padStart(2, "0"));
      number.setAttribute("aria-hidden", "true");
      item.append(number);
      if (chapter.photo) {
        const img = el("img", "chap-photo");
        img.src = chapter.photo;
        img.alt = chapter.title || "";
        img.loading = "lazy";
        img.addEventListener("error", () => img.remove());
        item.append(img);
      }
      item.append(el("p", "chap-when", chapter.when || ""), el("h3", "", chapter.title || ""), el("p", "", chapter.text || ""));
      list.append(item);
    });

    const prev = $("#storyPrev");
    const next = $("#storyNext");
    const step = (direction) => {
      const width = list.firstElementChild.getBoundingClientRect().width + 20;
      list.scrollBy({ left: direction * width, behavior: reduceMotion ? "auto" : "smooth" });
    };
    const sync = () => {
      const max = list.scrollWidth - list.clientWidth;
      $("#storyCtrl").hidden = max < 8;
      prev.disabled = list.scrollLeft < 8;
      next.disabled = list.scrollLeft > max - 8;
    };
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    list.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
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
      box.append(el("b", "grad", initials), el("span", "", "Photo coming soon"));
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
    lightbox.addEventListener("keydown", (event) => { if (event.key === "Escape") lightbox.close(); });

    layout();
  }

  /* ---------- Quiz ---------- */
  function renderQuiz(confetti) {
    const questions = (cfg.quiz || []).filter((q) => q && q.question && ["groom", "bride", "both"].includes(q.answer));
    if (!questions.length) {
      $("#quiz").hidden = true;
      return;
    }

    const names = { groom: groom.firstName || "Groom", bride: bride.firstName || "Bride" };
    const step = $("#quizStep");
    const text = $("#quizQ");
    const note = $("#quizNote");
    const next = $("#quizNext");
    const bar = $("#quizBar");
    const options = [...document.querySelectorAll(".quiz-opt")];
    let index = 0;
    let score = 0;

    const show = () => {
      const done = index >= questions.length;
      $("#quizOpts").hidden = done;
      next.hidden = !done;
      bar.style.width = `${(index / questions.length) * 100}%`;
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
        if (score === questions.length) {
          const rect = text.getBoundingClientRect();
          confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 70, 1.2);
        }
      } else {
        step.textContent = `Question ${index + 1} of ${questions.length}`;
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
          confetti(rect.left + rect.width / 2, rect.top, 18);
        }
        bar.style.width = `${((index + 1) / questions.length) * 100}%`;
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

  /* ---------- Catch the hearts ---------- */
  function setupCatch(confetti) {
    const SECONDS = 20;
    const field = $("#catchField");
    const over = $("#catchOver");
    const message = $("#catchMsg");
    const start = $("#catchStart");
    const scoreNode = $("#catchScore");
    const timeNode = $("#catchTime");
    const bestNode = $("#catchBest");
    let score = 0;
    let left = 0;
    let best = 0;
    let spawner = 0;
    let clock = 0;

    try { best = Number(localStorage.getItem("catchBest")) || 0; } catch { /* storage blocked */ }
    bestNode.textContent = best;

    const spawn = () => {
      const colors = accentColors();
      const heart = el("button", "heart");
      heart.type = "button";
      heart.tabIndex = -1;
      heart.setAttribute("aria-hidden", "true");
      heart.append(heartIcon());
      heart.style.setProperty("--x", `${4 + Math.random() * 80}%`);
      heart.style.setProperty("--s", `${38 + Math.random() * 22}px`);
      heart.style.setProperty("--c", colors[Math.floor(Math.random() * colors.length)]);
      heart.style.setProperty("--t", `${2.2 + Math.random() * 1.6}s`);
      if (reduceMotion) {
        heart.style.top = `${8 + Math.random() * 70}%`;
        setTimeout(() => heart.remove(), 1300);
      } else {
        heart.addEventListener("animationend", () => heart.remove());
      }
      field.append(heart);
    };

    const pop = (heart) => {
      if (!left || heart.classList.contains("pop")) return;
      const rect = heart.getBoundingClientRect();
      // Freeze the heart where it is before the pop animation replaces the fall.
      heart.style.top = `${rect.top - field.getBoundingClientRect().top}px`;
      heart.classList.add("pop");
      score += 1;
      scoreNode.textContent = score;
      confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 8, 0.6);
      if (reduceMotion) heart.remove();
    };

    const end = () => {
      clearInterval(spawner);
      clearInterval(clock);
      left = 0;
      field.querySelectorAll(".heart").forEach((heart) => heart.remove());
      const record = score > best;
      if (record) {
        best = score;
        bestNode.textContent = best;
        try { localStorage.setItem("catchBest", String(best)); } catch { /* storage blocked */ }
        const rect = field.getBoundingClientRect();
        confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 80, 1.3);
      }
      message.textContent = `You caught ${score} ${score === 1 ? "heart" : "hearts"}.${record ? " A new best!" : ""}`;
      start.textContent = "Play again";
      over.hidden = false;
      start.focus({ preventScroll: true });
    };

    start.addEventListener("click", () => {
      score = 0;
      left = SECONDS;
      scoreNode.textContent = "0";
      timeNode.textContent = left;
      over.hidden = true;
      field.style.setProperty("--drop", `${field.clientHeight + 70}px`);
      field.focus({ preventScroll: true });
      spawn();
      spawner = setInterval(spawn, 430);
      clock = setInterval(() => {
        left -= 1;
        timeNode.textContent = left;
        if (left <= 0) end();
      }, 1000);
    });

    field.addEventListener("pointerdown", (event) => {
      const heart = event.target instanceof Element ? event.target.closest(".heart") : null;
      if (heart) pop(heart);
    });
    field.addEventListener("keydown", (event) => {
      if (event.key !== " " && event.key !== "Enter") return;
      const heart = field.querySelector(".heart:not(.pop)");
      if (!left || event.target !== field) return;
      event.preventDefault();
      if (heart) pop(heart);
    });
  }

  /* ---------- Events ---------- */
  function renderEvents() {
    const events = cfg.events || [];
    if (!events.length) return hideSection("events");

    const list = $("#eventsList");
    events.forEach((event, i) => {
      const card = el("li", "ev tile reveal");
      card.style.setProperty("--d", `${(i % 2) * 0.1}s`);

      const top = el("p", "ev-top");
      const number = el("span", "ev-no", String(i + 1).padStart(2, "0"));
      number.setAttribute("aria-hidden", "true");
      top.append(number);
      if (event.kannada) top.append(el("span", "kn ev-kn", event.kannada));
      card.append(top, el("h3", "", event.name || ""));
      if (event.about) card.append(el("p", "ev-about", event.about));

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

      card.append(facts, actions);
      list.append(card);
    });
  }

  /* ---------- RSVP ---------- */
  function renderRsvp(confetti) {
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
        confetti(rect.left + rect.width / 2, rect.top, 60, 1.2);
      }
      window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
    });
  }

  /* ---------- Blessings ---------- */
  function setupBlessing(confetti) {
    const button = $("#blessBtn");
    const note = $("#blessNote");
    let count = 0;
    let timer = 0;

    const toss = () => {
      const rect = button.getBoundingClientRect();
      confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, 1.2);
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

  /* ---------- Confetti ---------- */
  function setupConfetti() {
    if (reduceMotion) return () => {};

    const canvas = el("canvas", "confetti");
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    let pieces = [];
    let running = false;
    let last = 0;
    let ratio = 1;

    const resize = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
    };
    window.addEventListener("resize", resize);
    resize();

    const frame = (now) => {
      const dt = Math.min((now - last) / 16.7, 3);
      last = now;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      pieces = pieces.filter((piece) => piece.life > 0 && piece.y < window.innerHeight + 20);
      pieces.forEach((piece) => {
        piece.vy += 0.17 * dt;
        piece.vx *= 0.99;
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.spin += piece.turn * dt;
        piece.flip += piece.flutter * dt;
        piece.life -= dt;
        ctx.setTransform(ratio, 0, 0, ratio, piece.x * ratio, piece.y * ratio);
        ctx.rotate(piece.spin);
        ctx.scale(1, Math.cos(piece.flip));
        ctx.globalAlpha = clamp01(piece.life / 30);
        ctx.fillStyle = piece.color;
        if (piece.round) {
          ctx.beginPath();
          ctx.arc(0, 0, piece.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-piece.size, -piece.size * 0.45, piece.size * 2, piece.size * 0.9);
        }
      });
      running = pieces.length > 0;
      if (running) requestAnimationFrame(frame);
    };

    return (x, y, count, power = 1) => {
      const colors = accentColors().concat("#f26b1d", "#3f8a45");
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2;
        const speed = (3 + Math.random() * 8) * power;
        pieces.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          spin: Math.random() * Math.PI,
          turn: (Math.random() - 0.5) * 0.3,
          flip: Math.random() * Math.PI,
          flutter: 0.1 + Math.random() * 0.2,
          size: 3 + Math.random() * 3,
          round: Math.random() < 0.3,
          life: 110 + Math.random() * 80,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
      if (pieces.length > 600) pieces.splice(0, pieces.length - 600);
      if (!running) {
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
      }
    };
  }

  /* ---------- Scroll ---------- */
  function setupScroll(confetti, words) {
    const nav = $("#nav");
    const progress = $("#progress");
    const hero = $("#top");
    const union = $("#union");
    let queued = false;
    let joined = false;

    const update = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? clamp01(window.scrollY / max) : 0})`;
      hero.style.setProperty("--hp", clamp01(window.scrollY / window.innerHeight).toFixed(3));

      const rect = union.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const raw = reduceMotion || span <= 0 ? 1 : clamp01((-rect.top / span) * 1.25);
      const lit = (raw / 0.62) * (words.length + 1);
      union.style.setProperty("--p", (raw * raw * (3 - 2 * raw)).toFixed(4));
      union.style.setProperty("--h", clamp01((raw - 0.7) / 0.28).toFixed(3));
      words.forEach((word, i) => { word.style.opacity = (0.14 + 0.86 * clamp01(lit - i)).toFixed(2); });

      const nowJoined = raw >= 0.98;
      if (nowJoined && !joined && document.body.classList.contains("entered")) {
        const heart = union.querySelector(".ring-heart").getBoundingClientRect();
        confetti(heart.left + heart.width / 2, heart.top + heart.height / 2, 50, 1.1);
      }
      if (nowJoined || raw < 0.5) joined = nowJoined;
      union.classList.toggle("joined", nowJoined);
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

    const current = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = nav.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
        if (link) link.setAttribute("aria-current", String(entry.isIntersecting));
      });
    }, { rootMargin: "-50% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach((section) => current.observe(section));
  }

  history.scrollRestoration = "manual";
  const confetti = setupConfetti();
  setupTheme();
  renderHero();
  const words = renderUnion();
  renderTicker();
  renderStory();
  renderAlbum();
  renderQuiz(confetti);
  setupCatch(confetti);
  renderEvents();
  renderRsvp(confetti);
  renderFooter();
  setupBlessing(confetti);
  setupScroll(confetti, words);
  setupIntro(setupMusic(), confetti);
})();
