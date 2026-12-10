"use strict";

// Relative path, so it also works on GitHub Pages (https://username.github.io/repo-name/)
const DATA_URL = "data/portfolio.json";

const $ = (id) => document.getElementById(id);

/* ---------- Small helper: build an element safely (no innerHTML for your data) ---------- */
function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "text") node.textContent = value;
    else if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  [].concat(children).forEach((child) => node.append(child));
  return node;
}

const list = (items, cls) =>
  el(
    "ul",
    cls ? { class: cls } : {},
    items.map((item) => el("li", { text: item })),
  );

const externalAttrs = (url) =>
  url.startsWith("mailto:")
    ? {}
    : { target: "_blank", rel: "noopener noreferrer" };

/* ---------- 1. Fetch the JSON, check it, parse it, render it ---------- */
async function loadPortfolio() {
  const status = $("status");
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`Could not load ${DATA_URL} (status ${response.status})`);
    }
    const data = await response.json();

    render(data);
    status.hidden = true; // hide "Loading portfolio..."
    initFeatures(data);
  } catch (error) {
    console.error(error);
    status.classList.add("error");
    status.textContent =
      "Sorry, the portfolio could not be loaded. Please check data/portfolio.json and refresh the page.";
  }
}

/* ---------- 2. Render every section from the JSON ---------- */
function render({ personalInfo: p, socialLinks, skills, education, projects }) {
  document.title = `${p.fullName} | Portfolio`;
  $("logo").textContent = p.logo || p.fullName;

  // Hero
  $("hero-photo").append(
    el("img", {
      src: p.profileImage,
      alt: p.profileAlt,
      width: 140,
      height: 140,
    }),
  );
  $("hero-title").textContent = p.fullName;
  $("hero-role").textContent = p.role;
  p.heroLines.forEach((line, i) => {
    if (i > 0) $("hero-lines").append(document.createElement("br"));
    $("hero-lines").append(line);
  });
  $("hero-cta").textContent = p.ctaText;
  $("hero-cta").setAttribute("href", p.ctaLink);
  $("hero-message").textContent = p.heroMessage;

  // About
  $("about-text").append(
    el("p", { text: p.about.intro }),
    el("p", { text: p.about.background }),
    el("p", { text: p.about.goals }),
  );
  $("about-interests").append(
    ...p.about.interests.map((item) => el("li", { text: item })),
  );

  // Skills
  if (p.skillsIntro) $("skills-intro").textContent = p.skillsIntro;
  $("skills-list").append(
    ...skills.map((group, i) =>
      el("li", { class: "step" }, [
        el("span", {
          class: "step-num",
          text: String(i + 1),
          "aria-hidden": "true",
        }),
        el("h3", { text: group.category }),
        list(group.items),
      ]),
    ),
  );

  // Projects
  if (p.workIntro) $("work-intro").textContent = p.workIntro;
  $("projects-list").append(
    ...projects.map((project) =>
      el(
        "article",
        { class: "project", "data-tech": project.technologies.join("|") },
        [
          el("img", {
            src: project.image,
            alt: project.imageAlt,
            loading: "lazy",
          }),
          el("div", { class: "project-body" }, [
            el("h3", { text: project.title }),
            el("p", { text: project.description }),
            el("div", { class: "project-foot" }, [
              list(project.technologies, "tags"),
              // This link is stretched over the whole card in CSS, so the full card is clickable
              el("a", {
                class: "project-link",
                href: project.link,
                "aria-label": `View project: ${project.title}`,
                text: "View project",
                ...externalAttrs(project.link),
              }),
            ]),
          ]),
        ],
      ),
    ),
  );

  // Education
  $("education-list").append(
    ...education.map((item) =>
      el("article", { class: "card" }, [
        el("h3", { text: item.program }),
        el("p", {
          class: "years",
          text: `${item.institution} | ${item.years}`,
        }),
        el("p", { text: item.description }),
      ]),
    ),
  );

  // Contact
  $("contact-message").textContent = p.heroMessage;
  $("contact-email").textContent = p.email;
  $("contact-email").setAttribute("href", `mailto:${p.email}`);
  $("contact-list").append(
    ...socialLinks.map((s) =>
      el("li", {}, [
        el("a", { class: "so", href: s.url, ...externalAttrs(s.url) }, [
          s.name,
        ]),
      ]),
    ),
  );

  // Footer (generated)
  $("footer").textContent =
    `© ${new Date().getFullYear()} ${p.fullName}. All rights reserved.`;
}

/* ---------- 3. Interactive features ---------- */
function initFeatures({ projects }) {
  // Feature 1: mobile menu
  const menuBtn = $("menu-btn");
  const navLinks = $("nav-links");
  menuBtn.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  navLinks.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", false);
  });

  // Feature 2: dark / light mode (dark is your default look)
  const themeBtn = $("theme-btn");
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeBtn.setAttribute("aria-pressed", theme === "dark");
    themeBtn.textContent = theme === "dark" ? "Light mode" : "Dark mode";
    try {
      localStorage.setItem("theme", theme);
    } catch (e) {
      /* storage not available */
    }
  }
  let saved = null;
  try {
    saved = localStorage.getItem("theme");
  } catch (e) {
    /* ignore */
  }
  setTheme(saved || "dark");
  themeBtn.addEventListener("click", () =>
    setTheme(
      document.documentElement.dataset.theme === "dark" ? "light" : "dark",
    ),
  );

  // Feature 3: project filter (buttons are built from the technologies in the JSON)
  const techs = ["All", ...new Set(projects.flatMap((p) => p.technologies))];
  const cards = document.querySelectorAll(".project");
  const chips = techs.map((tech) =>
    el("button", {
      class: "chip",
      type: "button",
      "aria-pressed": tech === "All",
      text: tech,
    }),
  );
  chips.forEach((chip, index) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("aria-pressed", c === chip));
      cards.forEach((card) => {
        card.hidden =
          index !== 0 && !card.dataset.tech.split("|").includes(techs[index]);
      });
    });
  });
  $("project-filters").append(...chips);

  // Feature 4: back-to-top button
  const toTop = $("to-top");
  window.addEventListener(
    "scroll",
    () => {
      toTop.hidden = window.scrollY < 500;
    },
    { passive: true },
  );
  toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));

  // Feature 6: nav and its text shrink after scrolling
  const header = document.querySelector(".site-header");
  window.addEventListener(
    "scroll",
    () => {
      header.classList.toggle("scrolled", window.scrollY > 40);
    },
    { passive: true },
  );

  // Feature 5: highlight the nav link of the section you are viewing
  const links = [...navLinks.querySelectorAll("a")];
  const sections = [...document.querySelectorAll("main section")];
  const setActive = (id) =>
    links.forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === `#${id}`),
    );

  let clickedNav = false; // true after clicking a nav link, until you scroll by hand

  // The "reading line" sits 40% down the screen. In the last screen of the page it slides down
  // to the bottom edge, so short sections at the end (Education, Contact) each get a fair turn.
  function updateActive() {
    const viewH = window.innerHeight;
    const remaining =
      document.documentElement.scrollHeight - viewH - window.scrollY;
    const t = remaining >= viewH ? 0.4 : 0.4 + 0.6 * (1 - remaining / viewH);
    const line = viewH * t;
    let current = sections[0];
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= line) current = section;
    });
    setActive(current.id);
  }

  links.forEach((a) =>
    a.addEventListener("click", () => {
      clickedNav = true;
      setActive(a.getAttribute("href").slice(1));
    }),
  );
  ["wheel", "touchmove", "keydown", "pointerdown"].forEach((evt) =>
    window.addEventListener(
      evt,
      () => {
        clickedNav = false;
      },
      { passive: true },
    ),
  );

  window.addEventListener(
    "scroll",
    () => {
      if (!clickedNav) updateActive();
    },
    { passive: true },
  );
  window.addEventListener("resize", updateActive);
  updateActive();
}

loadPortfolio();
