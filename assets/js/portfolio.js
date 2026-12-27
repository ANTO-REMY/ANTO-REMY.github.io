/**
 * Portfolio JavaScript
 * Theme toggle, navigation, scroll reveal, system filters,
 * hero terminal playback and the contact form.
 */

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

// Theme: respect the saved choice, otherwise follow the system preference.
const ThemeManager = {
  init() {
    const btn = document.querySelector(".theme-toggle");
    const root = document.documentElement;
    const colorMeta = document.querySelector('meta[name="theme-color"]');
    const systemTheme = window.matchMedia("(prefers-color-scheme: light)");
    let userSelected = false;

    try {
      const saved = localStorage.getItem("theme");
      userSelected = saved === "light" || saved === "dark";
    } catch (e) {
      // Storage may be unavailable in private or restricted browsing modes.
    }

    const apply = (theme) => {
      root.setAttribute("data-theme", theme);
      if (colorMeta) colorMeta.setAttribute("content", theme === "light" ? "#f7f8fa" : "#0b0f14");
      if (btn) {
        btn.setAttribute(
          "aria-label",
          `Switch to ${theme === "light" ? "dark" : "light"} theme`,
        );
      }
    };

    apply(root.getAttribute("data-theme") === "light" ? "light" : "dark");

    const followSystem = (event) => {
      if (!userSelected) apply(event.matches ? "light" : "dark");
    };
    if (systemTheme.addEventListener) {
      systemTheme.addEventListener("change", followSystem);
    } else {
      systemTheme.addListener(followSystem);
    }

    btn?.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      userSelected = true;
      apply(next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {
        /* storage unavailable */
      }
    });
  },
};

// Navigation: scrolled state, mobile menu, smooth anchor scroll, scroll-spy.
const NavManager = {
  init() {
    this.navbar = document.querySelector(".navbar");
    this.links = Array.from(document.querySelectorAll(".nav-links a"));
    this.sections = this.links
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    this.bindMobileMenu();
    this.bindSmoothScroll();

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          this.onScroll();
          ticking = false;
        });
      },
      { passive: true },
    );
    this.onScroll();
  },

  onScroll() {
    this.navbar?.classList.toggle("scrolled", window.scrollY > 20);

    const y = window.scrollY + 120;
    let current = "";
    this.sections.forEach((section) => {
      if (section.offsetTop <= y) current = section.id;
    });
    this.links.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${current}`);
    });
  },

  bindMobileMenu() {
    const btn = document.querySelector(".mobile-menu-btn");
    const menu = document.querySelector(".nav-links");
    if (!btn || !menu) return;

    const close = () => {
      menu.classList.remove("active");
      btn.classList.remove("active");
      btn.setAttribute("aria-expanded", "false");
    };

    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const open = menu.classList.toggle("active");
      btn.classList.toggle("active", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  },

  bindSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        const target = href === "#" ? null : document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 64;
        window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
      });
    });
  },
};

// Reveal-on-scroll.
const ScrollReveal = {
  init() {
    const elements = document.querySelectorAll(".reveal");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("active"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("active");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );
    elements.forEach((el) => observer.observe(el));
  },
};

// System filters: items carry data-cat; groups hide when empty.
const SystemFilter = {
  init() {
    this.buttons = document.querySelectorAll(".filter-btn");
    if (!this.buttons.length) return;

    this.buttons.forEach((btn) => {
      const container = btn.closest("section") || document;
      const filter = btn.dataset.filter;
      const count =
        filter === "all"
          ? container.querySelectorAll("article[data-cat]").length
          : container.querySelectorAll(`article[data-cat="${filter}"]`).length;
      const badge = document.createElement("span");
      badge.className = "count";
      badge.textContent = count;
      btn.appendChild(badge);

      btn.setAttribute("aria-pressed", btn.classList.contains("active") ? "true" : "false");
      btn.addEventListener("click", () => this.apply(btn));
    });
  },

  apply(activeBtn) {
    const container = activeBtn.closest("section") || document;
    const filter = activeBtn.dataset.filter;
    container.querySelectorAll(".filter-btn").forEach((b) => {
      const on = b === activeBtn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });

    container.querySelectorAll("[data-cat]").forEach((item) => {
      const show = filter === "all" || item.dataset.cat === filter;
      item.classList.toggle("is-hidden", !show);
      if (show) item.classList.add("active"); // ensure revealed
    });

    container.querySelectorAll(".sys-group").forEach((group) => {
      if (group.hasAttribute("data-cat")) return; // self-filtered above
      const visible = group.querySelector("[data-cat]:not(.is-hidden)");
      group.classList.toggle("is-hidden", !visible);
    });
  },
};

// Hero terminal: replays the static lines, typing the commands.
const Terminal = {
  init() {
    const body = document.getElementById("terminal");
    if (!body || prefersReducedMotion) return;

    const lines = Array.from(body.querySelectorAll(".line"));
    const plan = lines.map((line) => {
      const cmd = line.querySelector(".t-cmd");
      return { line, cmd, text: cmd ? cmd.textContent : "" };
    });

    plan.forEach(({ line, cmd }) => {
      line.style.display = "none";
      if (cmd) cmd.textContent = "";
    });

    const cursor = document.createElement("span");
    cursor.className = "t-cursor";

    let i = 0;
    const next = () => {
      if (i >= plan.length) return;
      const { line, cmd, text } = plan[i++];
      line.style.display = "";

      if (!cmd) {
        setTimeout(next, line.classList.contains("last") ? 0 : 70);
        return;
      }

      cmd.after(cursor);
      let c = 0;
      const type = () => {
        cmd.textContent = text.slice(0, ++c);
        if (c < text.length) {
          setTimeout(type, 38 + Math.random() * 40);
        } else {
          setTimeout(() => {
            cursor.remove();
            next();
          }, 320);
        }
      };
      setTimeout(type, 350);
    };

    // Start once the terminal is on screen.
    const start = () => setTimeout(next, 400);
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      });
      io.observe(body);
    } else {
      start();
    }
  },
};

// Contact form: use Formspree once its form ID has been configured.
const ContactForm = {
  init() {
    const form = document.querySelector(".contact-form");
    const status = document.querySelector("#form-status");
    const submit = form?.querySelector('button[type="submit"]');
    if (!form || !status || !submit) return;

    const showStatus = (message, state) => {
      status.textContent = message;
      status.dataset.state = state;
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      status.textContent = "";
      delete status.dataset.state;

      if (form.action.endsWith("/TODO_FORM_ID")) {
        showStatus("The contact form is not configured yet. Add the Formspree form ID to enable sending.", "error");
        return;
      }

      submit.disabled = true;
      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        if (!response.ok) {
          showStatus("Your message could not be sent. Please try again or email antoremyempire@gmail.com.", "error");
          return;
        }
        form.reset();
        showStatus("Thanks — your message has been sent.", "success");
      } catch {
        showStatus("The contact service could not be reached. Please try again or email antoremyempire@gmail.com.", "error");
      } finally {
        submit.disabled = false;
      }
    });
  },
};

document.addEventListener("DOMContentLoaded", () => {
  ThemeManager.init();
  NavManager.init();
  ScrollReveal.init();
  SystemFilter.init();
  Terminal.init();
  ContactForm.init();

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});
