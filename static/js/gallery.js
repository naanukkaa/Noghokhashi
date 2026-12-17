import { supabase, escapeHtml, formatGeorgianDate } from "./supabase.js";

const galleryContainer = document.getElementById("galleryContainer");
const lightbox = document.getElementById("galleryLightbox");
const lightboxImg = document.getElementById("lightboxImage");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("closeLightbox");

function openLightbox(item) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = item.image || "";
    lightboxImg.alt = item.caption || "გალერეის ფოტო";
    if (lightboxCaption) {
        const captionParts = [item.caption, formatGeorgianDate(item.date)].filter(Boolean);
        lightboxCaption.textContent = captionParts.join(" — ");
    }
    lightbox.classList.add("show");
    document.body.style.overflow = "hidden";
}

function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("show");
    document.body.style.overflow = "";
}

if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
}

if (lightbox) {
    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) closeLightbox();
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && lightbox?.classList.contains("show")) {
        closeLightbox();
    }
});

async function loadGallery() {
    if (!galleryContainer) return;

    try {
        const { data, error } = await supabase
            .from("gallery")
            .select("id, image, caption, date")
            .order("date", { ascending: false })
            .order("created_at", { ascending: false });

        if (error) throw error;

        galleryContainer.innerHTML = "";

        if (!data || data.length === 0) {
            galleryContainer.innerHTML = `<p class="empty-state-text">გალერეაში ფოტოები ჯერ არ არის დამატებული.</p>`;
            return;
        }

        data.forEach(item => {
            const card = document.createElement("figure");
            card.className = "gallery-item";
            card.innerHTML = `
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.caption || "სკოლის გალერეა")}" class="gallery-img" loading="lazy">
                ${item.caption ? `<figcaption class="gallery-caption">${escapeHtml(item.caption)}</figcaption>` : ""}
            `;
            card.addEventListener("click", () => openLightbox(item));
            galleryContainer.appendChild(card);
        });
    } catch (error) {
        console.error("Supabase gallery load error:", error);
        galleryContainer.innerHTML = `<p class="empty-state-text">გალერეის ჩატვირთვა ვერ მოხერხდა.</p>`;
    }
}

loadGallery();