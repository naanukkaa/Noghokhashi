import { supabase, escapeHtml, formatGeorgianDate } from "./supabase.js";

const container = document.getElementById("newsContainer");
const detailsPanel = document.getElementById("newsDetailsPanel");
const closeDetailsBtn = document.getElementById("closeNewsDetails");
const detailsImage = document.getElementById("newsDetailsImage");
const detailsTitle = document.getElementById("newsDetailsTitle");
const detailsDate = document.getElementById("newsDetailsDate");
const detailsDescription = document.getElementById("newsDetailsDescription");

function openNewsDetails(item) {
    if (!detailsPanel) return;

    detailsTitle.textContent = item.title || "";
    detailsDate.textContent = formatGeorgianDate(item.date);
    detailsDescription.textContent = item.description || "";

    if (item.image) {
        detailsImage.style.backgroundImage = `url("${item.image}")`;
        detailsImage.classList.remove("hidden");
    } else {
        detailsImage.style.backgroundImage = "none";
        detailsImage.classList.add("hidden");
    }

    detailsPanel.classList.add("show");
    document.body.style.overflow = "hidden";
}

function closeNewsDetails() {
    if (!detailsPanel) return;
    detailsPanel.classList.remove("show");
    document.body.style.overflow = "";
}

if (closeDetailsBtn) {
    closeDetailsBtn.addEventListener("click", closeNewsDetails);
}

if (detailsPanel) {
    detailsPanel.addEventListener("click", event => {
        if (event.target === detailsPanel) closeNewsDetails();
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && detailsPanel?.classList.contains("show")) {
        closeNewsDetails();
    }
});

async function loadNews() {
    if (!container) return;

    try {
        const { data, error } = await supabase
            .from("news")
            .select("id, title, description, date, image")
            .order("date", { ascending: false });

        if (error) throw error;

        container.innerHTML = "";

        if (!data || data.length === 0) {
            container.innerHTML = `<p class="empty-state-text">სიახლეები ჯერ არ არის დამატებული.</p>`;
            return;
        }

        data.forEach(item => {
            const article = document.createElement("article");
            article.className = "news-card";
            article.dataset.id = item.id;

            const imageHtml = item.image
                ? `<div class="news-card-media"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy"></div>`
                : `<div class="news-card-media no-image"><span>ფოტო არ არის</span></div>`;

            article.innerHTML = `
                ${imageHtml}
                <div class="news-content">
                    <time class="news-date">${escapeHtml(formatGeorgianDate(item.date))}</time>
                    <h2 class="news-title">${escapeHtml(item.title)}</h2>
                    <p class="news-description">${escapeHtml(item.description)}</p>
                    <span class="news-read-more">სრულად წაკითხვა →</span>
                </div>
            `;

            article.addEventListener("click", () => openNewsDetails(item));
            container.appendChild(article);
        });
    } catch (error) {
        console.error("Supabase news load error:", error);
        container.innerHTML = `<p class="empty-state-text">სიახლეების ჩატვირთვა ვერ მოხერხდა.</p>`;
    }
}

loadNews();