import { supabase, escapeHtml } from "./supabase.js";

const switcher = document.getElementById("clubsSwitcher");
const panels = document.getElementById("clubPanels");

let clubs = [];
let selectedClubId = null;

function createActivitiesList(activities) {
    if (!activities) return "";
    const lines = activities
        .split("\n")
        .map(line => line.trim())
        .filter(Boolean);

    if (!lines.length) return "";

    return `
        <ul class="club-custom-list">
            ${lines.map(line => `<li>${escapeHtml(line)}</li>`).join("")}
        </ul>
    `;
}

async function loadClubPhotos(clubId) {
    const { data, error } = await supabase
        .from("club_photos")
        .select("id, image")
        .eq("club_id", clubId)
        .order("created_at", { ascending: true });

    if (error) {
        console.error("Club photos load error:", error);
        return [];
    }
    return data || [];
}

function initializeGalleries() {
    if (typeof $ === "undefined" || typeof $.fn.slick === "undefined") return;

    $(".club-mini-gallery").each(function () {
        const gallery = $(this);
        if (gallery.hasClass("slick-initialized")) {
            gallery.slick("unslick");
        }

        const count = gallery.children().length;
        if (count === 0) return;

        gallery.slick({
            slidesToShow: Math.min(3, count),
            slidesToScroll: 1,
            autoplay: count > 3,
            autoplaySpeed: 2800,
            infinite: count > 3,
            arrows: count > 1,
            dots: true,
            responsive: [
                { breakpoint: 992, settings: { slidesToShow: Math.min(2, count) } },
                { breakpoint: 576, settings: { slidesToShow: 1, arrows: false } }
            ]
        });
    });
}

function selectClub(clubId) {
    selectedClubId = clubId;

    document.querySelectorAll(".club-point").forEach(point => {
        point.classList.toggle("active", point.dataset.clubId === clubId);
    });

    document.querySelectorAll(".club-panel").forEach(panel => {
        panel.classList.toggle("active", panel.dataset.clubId === clubId);
    });

    setTimeout(() => {
        const activeGallery = document.querySelector(
            `.club-panel[data-club-id="${clubId}"] .club-mini-gallery`
        );
        if (activeGallery && typeof $ !== "undefined" && $(activeGallery).hasClass("slick-initialized")) {
            $(activeGallery).slick("setPosition");
        }
    }, 80);
}

async function createClubPanel(club, isActive) {
    const panel = document.createElement("div");
    panel.className = isActive ? "club-panel active" : "club-panel";
    panel.dataset.clubId = club.id;

    const photos = await loadClubPhotos(club.id);

    const logoHtml = club.logo
        ? `<img src="${escapeHtml(club.logo)}" alt="${escapeHtml(club.name)}" loading="lazy">`
        : `<div class="club-image-placeholder">ფოტო არ არის დამატებული</div>`;

    const activitiesHtml = createActivitiesList(club.activities);

    const galleryHtml = photos.length
        ? `
            <div class="club-mini-gallery">
                ${photos.map(photo => `
                    <div class="club-gallery-slide">
                        <div class="club-photo-wrapper">
                            <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(club.name)}" loading="lazy">
                        </div>
                    </div>
                `).join("")}
            </div>
        `
        : `<p class="club-no-photos">შეხვედრების ფოტოები ჯერ არ არის დამატებული.</p>`;

    panel.innerHTML = `
        <div class="club-image-side">${logoHtml}</div>
        <div class="club-text-side">
            <div class="club-badge-row">
                ${club.direction ? `<span class="club-badge">${escapeHtml(club.direction)}</span>` : ""}
                ${club.students_count !== null && club.students_count !== undefined
                    ? `<span class="club-members">${club.students_count} მოსწავლე</span>`
                    : ""}
            </div>
            <h3>${escapeHtml(club.name)}</h3>
            ${club.teacher ? `<p class="club-meta"><strong>ხელმძღვანელი:</strong> ${escapeHtml(club.teacher)}</p>` : ""}
            ${club.description ? `<p class="club-description">${escapeHtml(club.description)}</p>` : ""}
            ${activitiesHtml ? `<p class="club-list-title">ძირითადი აქტივობები:</p>${activitiesHtml}` : ""}
            <div class="club-gallery-section">
                <p class="club-list-title">შეხვედრების ფოტოები:</p>
                ${galleryHtml}
            </div>
        </div>
    `;

    return panel;
}

async function loadClubs() {
    if (!switcher || !panels) return;

    try {
        const { data, error } = await supabase
            .from("clubs")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: true });

        if (error) throw error;

        clubs = data || [];
        switcher.innerHTML = "";
        panels.innerHTML = "";

        if (!clubs.length) {
            panels.innerHTML = `
                <div class="clubs-empty">
                    <h3>კლუბები ჯერ არ არის დამატებული</h3>
                    <p>კლუბებისა და წრეების შესახებ ინფორმაცია მალე დაემატება.</p>
                </div>
            `;
            return;
        }

        selectedClubId = clubs[0].id;

        for (const club of clubs) {
            const point = document.createElement("button");
            point.type = "button";
            point.className = club.id === selectedClubId ? "club-point active" : "club-point";
            point.textContent = club.name;
            point.dataset.clubId = club.id;
            point.addEventListener("click", () => selectClub(club.id));
            switcher.appendChild(point);

            const panel = await createClubPanel(club, club.id === selectedClubId);
            panels.appendChild(panel);
        }

        initializeGalleries();
    } catch (error) {
        console.error("Clubs load error:", error);
        panels.innerHTML = `
            <div class="clubs-empty">
                <h3>კლუბების ჩატვირთვა ვერ მოხერხდა</h3>
                <p>გთხოვთ, მოგვიანებით სცადოთ თავიდან.</p>
            </div>
        `;
    }
}

loadClubs();