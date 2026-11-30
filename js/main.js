// ---------- Mobile menu: close on outside click or Escape ----------
const menu = document.querySelector(".menu");

if (menu) {
    document.addEventListener("click", (e) => {
        if (menu.open && !menu.contains(e.target)) menu.open = false;
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.open) {
            menu.open = false;
            menu.querySelector("summary").focus();
        }
    });
}


// ---------- index.html: typewriter effect on the hero text ----------
const tagline = document.querySelector("#home-hero p");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (tagline && !reduceMotion) {
    const text = tagline.textContent;
    // screen readers get the full text; the typed span is visual only
    tagline.innerHTML = `<span class="visually-hidden">${text}</span><span aria-hidden="true"></span>`;
    const typed = tagline.lastChild;
    let i = 0;

    const timer = setInterval(() => {
        typed.textContent += text[i];
        i++;
        if (i === text.length) clearInterval(timer);
    }, 60);
}


// ---------- about.html nav: highlight current section in the table of contents ----------
const tocLinks = document.querySelectorAll(".toc a");
const sections = document.querySelectorAll(".page-section");

function highlightToc() {
    // nothing is highlighted until a section reaches the top of the screen
    let current = null;
    for (const section of sections) {
        if (section.getBoundingClientRect().top < 150) current = section;
    }
    // short last sections never reach the top, so at the bottom of the page pick the last one
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) current = sections[sections.length - 1];
    for (const link of tocLinks) {
        link.classList.toggle("active", current !== null && link.hash === "#" + current.id);
    }
}

if (tocLinks.length && sections.length) {
    window.addEventListener("scroll", highlightToc);
    highlightToc();
}


// ---------- Contact form: validate, then send with Formspree ----------
const form = document.querySelector("#contact-form");

function validateField(input) {
    let message = "";
    if (input.value.trim() === "") message = "This field is required.";
    else if (input.validity.typeMismatch) message = "Enter a valid email address.";
    else if (input.id === "message" && input.value.trim().length < 10) message = "Message must be at least 10 characters.";

    document.querySelector("#" + input.id + "-error").textContent = message;
    input.setAttribute("aria-invalid", message !== "");
    return message === "";
}

if (form) {
    const fields = form.querySelectorAll("#name, #email, #message");
    const button = form.querySelector("button");
    const status = document.querySelector("#form-status");
    form.noValidate = true;   // use our messages instead of browser popups

    for (const field of fields) {
        field.addEventListener("blur", () => validateField(field));
        field.addEventListener("input", () => {
            if (field.getAttribute("aria-invalid") === "true") validateField(field);
        });
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const invalid = [...fields].filter((field) => !validateField(field));
        if (invalid.length) {
            invalid[0].focus();
            return;
        }

        button.disabled = true;
        button.textContent = "Sending...";
        status.textContent = "";

        try {
            const response = await fetch(form.action, {
                method: "POST",
                body: new FormData(form),
                headers: { Accept: "application/json" },
            });
            if (!response.ok) throw new Error();
            form.reset();
            status.className = "success";
            status.textContent = "Thanks! I'll get back to you soon.";
        } catch {
            status.className = "fail";
            status.textContent = "Something went wrong. Email me at brandonenlund@gmail.com.";
        } finally {
            button.disabled = false;
            button.textContent = "Send";
        }
    });
}


// ---------- Detail cards: load JSON archives, show a card in a <dialog> ----------
const dialog = document.createElement("dialog");
dialog.id = "detail-card";
dialog.setAttribute("aria-labelledby", "card-title");
dialog.tabIndex = -1;   // lets the card itself take focus (see showCard)
document.body.append(dialog);

let cards = {};

// turn an array into HTML, or "" if the field is missing
const each = (items, fn) => (items ? items.map(fn).join("") : "");

function showCard(id) {
    const card = cards[id];
    const meta = [card.date, card.role].filter(Boolean).join(" · ");

    // right column: only built if the card has something to put there
    const side =
        (card.result ? `<p class="card-result"><small>Result</small>${card.result}</p>` : "") +
        (card.skills ? `<h3>Skills</h3><p class="card-skills">${each(card.skills, (s) => `<span>${s}</span>`)}</p>` : "") +
        (card.links ? `<h3>Links</h3><ul class="card-links">${each(card.links, (l) => `<li><a href="${l.url}" target="_blank">${l.label}</a></li>`)}</ul>` : "");

    dialog.innerHTML = `<div class="card-frame"><div class="card-body">
        <div class="card-bar">
            <span>~/${id.replace("-", "/")}</span>
            <button class="card-close" aria-label="Close">✕</button>
        </div>
        <div class="card-content">
            ${card.image ? `<img src="${card.image}" alt="">` : ""}
            <div class="card-main">
                ${meta ? `<p class="card-meta">${meta}</p>` : ""}
                <h2 id="card-title">${card.title}</h2>
                ${card.summary ? `<p>${card.summary}</p>` : ""}
                ${card.details ? `<ul>${each(card.details, (d) => `<li>${d}</li>`)}</ul>` : ""}
            </div>
            ${side ? `<aside class="card-side">${side}</aside>` : ""}
        </div>
    </div></div>`;
    rx = ry = targetX = targetY = 0;   // start flat, no leftover tilt
    dialog.style.transform = "";
    dialog.showModal();
    cancelAnimationFrame(frame);   // never run two tilt loops at once
    if (!reduceMotion) tilt();
    dialog.focus();   // showModal focuses the first link/button, which draws a focus ring; focus the card instead
}

// close on the ✕ button, or a click on the backdrop (
dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest(".card-close")) dialog.close();
});

// tilt: each frame, ease the card a bit closer to the angle the mouse points at
let rx = 0, ry = 0, targetX = 0, targetY = 0, frame;

dialog.addEventListener("mousemove", (e) => {
    // based on the window, not the card, so the card's own tilt can't feed back into it
    targetY = (e.clientX / window.innerWidth - 0.5) * 8;    // -4 to 4 degrees
    targetX = (e.clientY / window.innerHeight - 0.5) * -8;
});

dialog.addEventListener("mouseleave", () => (targetX = targetY = 0));

function tilt() {
    if (!dialog.open) return;
    rx += (targetX - rx) * 0.1;   // move 10% of the remaining distance
    ry += (targetY - ry) * 0.1;
    dialog.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    frame = requestAnimationFrame(tilt);
}

async function loadCards() {
    try {
        const files = ["events", "projects", "extended"].map((name) =>
            fetch(`data/${name}-archive.json`).then((r) => r.json())
        );
        cards = Object.assign({}, ...(await Promise.all(files)));
    } catch (err) {
        console.error("Could not load card archives:", err);
        return;
    }

    // add a button to every section that has a matching card
    for (const section of document.querySelectorAll("main section[id]")) {
        if (!cards[section.id]) continue;
        const button = document.createElement("button");
        button.className = "btn card-open";
        button.textContent = "More details";
        button.setAttribute("aria-label", "More details: " + cards[section.id].title);
        button.addEventListener("click", () => showCard(section.id));
        section.append(button);
    }

    // open a card from a link like events.html#events-pcdc2026
    const id = location.hash.slice(1);
    if (cards[id]) showCard(id);

    if (searchInput) setupSearch();
}

loadCards();


// ---------- search.html: find cards by skill ----------
const searchInput = document.querySelector("#skill-search");
const searchStatus = document.querySelector("#search-status");
const results = document.querySelector("#search-results");
let skills = [];
let blurbs = {};   // section id -> that <section> from its page, for the title and description

async function setupSearch() {
    // every skill from every card, no duplicates, A-Z, as autofill options
    skills = [...new Set(Object.values(cards).flatMap((card) => card.skills || []))].sort();
    document.querySelector("#skill-list").innerHTML = each(skills, (s) => `<option value="${s}">`);

    // read the descriptions already written on the other pages
    for (const page of ["events.html", "projects.html", "current.html"]) {
        const html = await fetch(page).then((r) => r.text());
        const doc = new DOMParser().parseFromString(html, "text/html");
        for (const section of doc.querySelectorAll("section[id]")) blurbs[section.id] = section;
    }

    searchInput.addEventListener("input", showResults);
}

function showResults() {
    const text = searchInput.value.trim().toLowerCase();
    const skill = skills.find((s) => s.toLowerCase() === text);
    results.innerHTML = "";
    searchInput.setAttribute("aria-invalid", text !== "" && !skill);

    if (!text) return (searchStatus.textContent = "");
    if (!skill) return (searchStatus.textContent = "Pick a skill from the list.");

    const ids = Object.keys(cards).filter((id) => cards[id].skills?.includes(skill));
    searchStatus.textContent = `${ids.length} result${ids.length === 1 ? "" : "s"} for ${skill}`;
    results.innerHTML = each(ids, (id) => {
        const section = blurbs[id];
        const title = section?.querySelector("h3").innerHTML ?? cards[id].title;
        const desc = section?.querySelector("p").innerHTML ?? cards[id].summary;
        return `<li class="result" data-id="${id}"><h3><button>${title}</button></h3><p>${desc}</p></li>`;
    });
}

// a click anywhere on a result opens its card (links inside the description still work)
if (results) {
    results.addEventListener("click", (e) => {
        const result = e.target.closest(".result");
        if (result && !e.target.closest("a")) showCard(result.dataset.id);
    });
}
