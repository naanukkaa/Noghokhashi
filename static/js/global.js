// =========================================================
// PAGE LOADER
// =========================================================
const loader = document.getElementById("pageLoader");

function hidePageLoader() {
    if (loader) loader.classList.add("hide");
}

if (document.readyState === "complete") {
    setTimeout(hidePageLoader, 200);
} else {
    window.addEventListener("load", () => {
        setTimeout(hidePageLoader, 200);
    }, { once: true });
}

setTimeout(hidePageLoader, 2000);


// =========================================================
// HEADER SCROLL TRANSITION & MOBILE MENU
// =========================================================
const header = document.querySelector(".main-navbar");
const burger = document.querySelector(".burger");
const menu = document.querySelector(".menu");

if (header) {
    const updateHeaderState = () => {
        header.classList.toggle("scrolled", window.scrollY > 40);
    };
    updateHeaderState();
    window.addEventListener("scroll", updateHeaderState, { passive: true });
}

if (burger && menu) {
    burger.addEventListener("click", () => {
        const isOpen = menu.classList.toggle("active");
        burger.classList.toggle("active", isOpen);
        burger.setAttribute("aria-expanded", String(isOpen));
        document.body.style.overflow = isOpen ? "hidden" : "";
    });

    const desktopView = window.matchMedia("(min-width: 1201px)");

    desktopView.addEventListener("change", (event) => {
        if (event.matches && menu.classList.contains("active")) {
            burger.click();
        }
    });
}


const dropdowns = document.querySelectorAll(".dropdown");
dropdowns.forEach(dropdown => {
    const trigger = dropdown.querySelector(".dropdown-link");
    if (!trigger) return;

    trigger.addEventListener("click", event => {
        event.preventDefault();
        if (window.innerWidth <= 1200) {
            const isActive = dropdown.classList.contains("active");
            dropdowns.forEach(d => d.classList.remove("active"));
            if (!isActive) dropdown.classList.add("active");
        }
    });
});

// =========================================================
// SCROLL TO TOP
// =========================================================
const scrollBtn = document.getElementById("scrollTopBtn");
if (scrollBtn) {
    window.addEventListener("scroll", () => {
        scrollBtn.classList.toggle("show", window.scrollY > 360);
    }, { passive: true });

    scrollBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// =========================================================
// FADE-IN OBSERVER
// =========================================================
const fadeElements = document.querySelectorAll(".fade-in");
if (fadeElements.length) {
    const fadeObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("show");
                fadeObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    fadeElements.forEach(el => fadeObserver.observe(el));
}

// =========================================================
// LEDGER STAT COUNTERS
// =========================================================
const counters = document.querySelectorAll(".stat-number");
const ledgerSection = document.querySelector(".ledger-section");

function animateCounters() {
    counters.forEach(counter => {
        const target = Number(counter.dataset.target) || 0;
        const duration = 850;
        const startTime = performance.now();

        const step = now => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            counter.textContent = String(Math.round(target * eased));
            if (progress < 1) requestAnimationFrame(step);
            else counter.textContent = String(target);
        };
        requestAnimationFrame(step);
    });
}

if (ledgerSection && counters.length) {
    const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) {
            animateCounters();
            observer.disconnect();
        }
    }, { threshold: 0.25 });
    observer.observe(ledgerSection);
}

// =========================================================
// PHONE CONFIRM HELPER
// =========================================================
window.confirmCall = function confirmCall(number) {
    if (confirm("გსურთ დარეკვა?")) {
        window.location.href = "tel:" + number;
    }
};

// =========================================================
// HOMEPAGE: ASYMMETRIC NEWS SPREAD (SUPABASE)
// =========================================================
const featuredNewsEl = document.getElementById("featuredNews");
const secondaryNewsEl = document.getElementById("secondaryNewsList");

async function loadHomeNewsSpread() {
    if (!featuredNewsEl || !secondaryNewsEl) return;

    try {
        const { supabase, escapeHtml, formatGeorgianDate } = await import("./supabase.js");
        const { data, error } = await supabase
            .from("news")
            .select("id, title, description, date, image")
            .order("date", { ascending: false })
            .limit(5);

        if (error) throw error;

        if (!data || !data.length) {
            featuredNewsEl.innerHTML = `<p class="empty-state-text">სიახლეები ჯერ არ არის დამატებული.</p>`;
            secondaryNewsEl.innerHTML = "";
            return;
        }

        const [lead, ...rest] = data;

        featuredNewsEl.innerHTML = `
            <a href="other-pages/news.html" class="news-lead-card">
                <div class="news-lead-media">
                    ${lead.image ? `<img src="${escapeHtml(lead.image)}" alt="${escapeHtml(lead.title)}">` : ""}
                </div>
                <time class="news-meta-date">${escapeHtml(formatGeorgianDate(lead.date))}</time>
                <h3 class="news-lead-title">${escapeHtml(lead.title)}</h3>
                <p class="news-lead-excerpt">${escapeHtml(lead.description)}</p>
                <span class="news-read-link">სრულად წაკითხვა →</span>
            </a>
        `;

        secondaryNewsEl.innerHTML = rest.map(item => `
            <a href="other-pages/news.html" class="news-feed-item">
                <div class="news-feed-thumb">
                    ${item.image ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy">` : ""}
                </div>
                <div>
                    <time class="news-meta-date">${escapeHtml(formatGeorgianDate(item.date))}</time>
                    <h4 class="news-feed-title">${escapeHtml(item.title)}</h4>
                </div>
            </a>
        `).join("");
    } catch (error) {
        console.error("Home news load error:", error);
        featuredNewsEl.innerHTML = `<p class="empty-state-text">სიახლეების ჩატვირთვა ვერ მოხერხდა.</p>`;
    }
}

if (featuredNewsEl && secondaryNewsEl) {
    loadHomeNewsSpread();
}

// =========================================================
// HOMEPAGE: INTERACTIVE CLUBS DIRECTORY (SUPABASE)
// =========================================================
const clubsIndexEl = document.getElementById("clubsIndexList");
const clubPreviewEl = document.getElementById("clubPreviewPanel");

function renderClubPreview(club, escapeHtml) {
    if (!clubPreviewEl || !club) return;

    const mediaHtml = club.logo
        ? `<img src="${escapeHtml(club.logo)}" alt="${escapeHtml(club.name)}">`
        : `<div class="club-preview-placeholder">${escapeHtml((club.name || "კ")[0])}</div>`;

    clubPreviewEl.innerHTML = `
        <div class="club-preview-image">${mediaHtml}</div>
        <div class="club-preview-body">
            ${club.direction ? `<span class="club-preview-tag">${escapeHtml(club.direction)}</span>` : ""}
            <h3 class="club-preview-title">${escapeHtml(club.name)}</h3>
            <p class="club-preview-desc">${escapeHtml(club.description || "გაეცანით კლუბის საქმიანობასა და შეხვედრების გალერეას.")}</p>
            <a href="other-pages/studying-process/wreebi.html" class="news-read-link">კლუბის გვერდი →</a>
        </div>
    `;
}

async function loadHomeClubsDirectory() {
    if (!clubsIndexEl || !clubPreviewEl) return;

    try {
        const { supabase, escapeHtml } = await import("./supabase.js");
        const { data, error } = await supabase
            .from("clubs")
            .select("id, name, direction, students_count, description, logo")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: true });

        if (error) throw error;

        if (!data || !data.length) {
            clubsIndexEl.innerHTML = `<p class="empty-state-text">კლუბები ჯერ არ არის დამატებული.</p>`;
            clubPreviewEl.style.display = "none";
            return;
        }

        clubsIndexEl.innerHTML = data.map((club, index) => {
            const num = String(index + 1).padStart(2, "0");
            const meta = [
                club.direction,
                club.students_count != null ? `${club.students_count} მოსწავლე` : null
            ].filter(Boolean).join(" • ");

            return `
                <button type="button" class="club-index-row ${index === 0 ? "active" : ""}" data-index="${index}">
                    <span class="club-row-num">${num}</span>
                    <span class="club-row-name">${escapeHtml(club.name)}</span>
                    <span class="club-row-meta">${escapeHtml(meta)}</span>
                </button>
            `;
        }).join("");

        renderClubPreview(data[0], escapeHtml);

        const rows = clubsIndexEl.querySelectorAll(".club-index-row");
        const activateRow = row => {
            const idx = Number(row.dataset.index);
            rows.forEach(r => r.classList.toggle("active", r === row));
            renderClubPreview(data[idx], escapeHtml);
        };

        rows.forEach(row => {
            row.addEventListener("mouseenter", () => activateRow(row));
            row.addEventListener("click", () => activateRow(row));
        });
    } catch (error) {
        console.error("Home clubs load error:", error);
        clubsIndexEl.innerHTML = `<p class="empty-state-text">კლუბების ჩატვირთვა ვერ მოხერხდა.</p>`;
    }
}


if (clubsIndexEl && clubPreviewEl) {
    loadHomeClubsDirectory();
}

// =========================================================
// CONTACT FORM (EmailJS)
// =========================================================
(function initEmailJs() {
    if (typeof emailjs !== "undefined") {
        emailjs.init("1P6ddswelR4QKXOgA");
    }
})();

const contactForm = document.getElementById("contactForm");
if (contactForm) {
    contactForm.addEventListener("submit", event => {
        event.preventDefault();
        const name = document.getElementById("name")?.value.trim();
        const email = document.getElementById("email")?.value.trim();
        const subject = document.getElementById("subject")?.value.trim();
        const message = document.getElementById("message")?.value.trim();

        if (!name || !email || !subject || !message) {
            alert("გთხოვთ, შეავსოთ ყველა ველი.");
            return;
        }

        const submitBtn = contactForm.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.dataset.originalText = submitBtn.textContent;
            submitBtn.textContent = "იგზავნება...";
        }

        emailjs
            .send("service_b4n51sl", "template_8nfs1up", { name, email, subject, message })
            .then(() => {
                alert("შეტყობინება წარმატებით გაიგზავნა!");
                contactForm.reset();
            })
            .catch(error => {
                console.error("EmailJS error:", error);
                alert("გაგზავნა ვერ მოხერხდა. გთხოვთ, სცადოთ მოგვიანებით.");
            })
            .finally(() => {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = submitBtn.dataset.originalText || "გაგზავნა";
                }
            });
    });
}

// =========================================================
// HISTORY PAGE TIMELINE TABS
// =========================================================
const historyPoints = document.querySelectorAll(".history-point");
const historyPanels = document.querySelectorAll(".history-panel");

if (historyPoints.length && historyPanels.length) {
    historyPoints.forEach(point => {
        point.addEventListener("click", () => {
            const targetPanel = document.getElementById(point.dataset.target);
            if (!targetPanel) return;

            historyPoints.forEach(item => item.classList.remove("active"));
            historyPanels.forEach(panel => panel.classList.remove("active"));

            point.classList.add("active");
            targetPanel.classList.add("active");
        });
    });
}

// =========================================================
// WEBSPROUT FOOTER CREDIT
// =========================================================
const footerBottom = document.querySelector(".footer-bottom");
if (footerBottom && !footerBottom.querySelector(".websprout-credit")) {
    const logoUrl = new URL("../icon/logo.png", import.meta.url).href;
    const credit = document.createElement("a");
    credit.href = "https://www.facebook.com/profile.php?id=61586914179596"; // <-- აქ ჩასვი შენი ბმული
    credit.target = "_blank";
    credit.rel = "noopener noreferrer";
    credit.className = "websprout-credit";
    credit.innerHTML = `
        <span>ვებსაიტი დაამზადა</span>
        <img src="${logoUrl}" alt="WebSprout" class="websprout-logo">
        <strong>WebSprout</strong>
    `;
    footerBottom.appendChild(credit);
}
