import {
    supabase,
    escapeHtml,
    getStoragePathFromUrl,
    formatGeorgianDate
} from "./supabase.js";

// =========================================================
// BUCKET NAMES
// =========================================================
const NEWS_BUCKET = "news-images";
const GALLERY_BUCKET = "gallery-images";
const CLUB_LOGO_BUCKET = "club-logos";
const CLUB_PHOTO_BUCKET = "club-images";

// =========================================================
// DOM ELEMENTS: AUTH & LAYOUT
// =========================================================
const loginSection = document.getElementById("adminLoginSection");
const dashboardSection = document.getElementById("adminDashboardSection");
const loginForm = document.getElementById("adminLoginForm");
const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");
const loginErrorBox = document.getElementById("loginError");
const adminUserEmailEl = document.getElementById("adminUserEmail");
const logoutBtn = document.getElementById("adminLogoutBtn");

const tabButtons = document.querySelectorAll(".admin-tab-btn");
const tabPanels = document.querySelectorAll(".admin-tab-panel");

// Action loader
const actionLoader = document.getElementById("actionLoader");
const actionLoaderTitle = document.getElementById("actionLoaderTitle");
const actionLoaderText = document.getElementById("actionLoaderText");

// News elements
const newsForm = document.getElementById("newsForm");
const newsFormHeading = document.getElementById("newsFormHeading");
const newsIdInput = document.getElementById("newsId");
const newsTitleInput = document.getElementById("newsTitle");
const newsDescInput = document.getElementById("newsDesc");
const newsDateInput = document.getElementById("newsDate");
const newsImageInput = document.getElementById("newsImage");
const newsImagePreview = document.getElementById("newsImagePreview");
const newsCancelBtn = document.getElementById("newsCancelBtn");
const newsSearchInput = document.getElementById("newsSearchInput");
const newsListEl = document.getElementById("adminNewsList");

// Gallery elements
const galleryForm = document.getElementById("galleryForm");
const galleryImageInput = document.getElementById("galleryImage");
const galleryCaptionInput = document.getElementById("galleryCaption");
const galleryDateInput = document.getElementById("galleryDate");
const galleryPreview = document.getElementById("galleryPreview");
const galleryListEl = document.getElementById("adminGalleryList");

// Clubs elements
const clubForm = document.getElementById("clubForm");
const clubFormHeading = document.getElementById("clubFormHeading");
const clubIdInput = document.getElementById("clubId");
const clubNameInput = document.getElementById("clubName");
const clubDirectionInput = document.getElementById("clubDirection");
const clubStudentsInput = document.getElementById("clubStudents");
const clubTeacherInput = document.getElementById("clubTeacher");
const clubDescriptionInput = document.getElementById("clubDescription");
const clubActivitiesInput = document.getElementById("clubActivities");
const clubSortOrderInput = document.getElementById("clubSortOrder");
const clubLogoInput = document.getElementById("clubLogo");
const clubLogoPreview = document.getElementById("clubLogoPreview");
const clubCancelBtn = document.getElementById("clubCancelBtn");
const clubsListEl = document.getElementById("adminClubsList");

// =========================================================
// STATE
// =========================================================
let allNews = [];
let allGallery = [];
let allClubs = [];

// =========================================================
// HELPERS
// =========================================================
function showLoader(title = "გთხოვთ, დაელოდოთ...", text = "მოქმედება სრულდება") {
    if (!actionLoader) return;
    actionLoaderTitle.textContent = title;
    actionLoaderText.textContent = text;
    actionLoader.classList.add("show");
    document.body.style.overflow = "hidden";
}

function hideLoader() {
    if (!actionLoader) return;
    actionLoader.classList.remove("show");
    document.body.style.overflow = "";
}

function getTodayString() {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function getFileExtension(fileName) {
    const parts = String(fileName || "").split(".");
    return parts.length > 1 ? parts.pop().toLowerCase() : "jpg";
}

async function uploadToBucket(bucket, file, folderPrefix = "") {
    file = await compressImageToWebP(file);
    const ext = getFileExtension(file.name);
    const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = folderPrefix ? `${folderPrefix}/${uniqueName}` : uniqueName;

    const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, { upsert: false, contentType: file.type });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return { publicUrl: data.publicUrl, filePath };
}

async function removeFromBucketByUrl(bucket, url) {
    const path = getStoragePathFromUrl(url, bucket);
    if (!path) return;
    const { error } = await supabase.storage.from(bucket).remove([path]);
    if (error) console.warn(`Storage delete warning (${bucket}):`, error);
}

// =========================================================
// AUTHENTICATION & ADMIN VERIFICATION
// =========================================================
async function verifyAdminSession(session) {
    if (!session?.user) {
        showLoginView();
        return;
    }

    const { data, error } = await supabase
        .from("admin_users")
        .select("email")
        .eq("user_id", session.user.id)
        .maybeSingle();

    if (error || !data) {
        await supabase.auth.signOut();
        showLoginView("თქვენ არ გაქვთ ადმინისტრატორის უფლება.");
        return;
    }

    showDashboardView(data.email);
    await Promise.all([loadNews(), loadGallery(), loadClubs()]);
}

function showLoginView(errorMessage = "") {
    loginSection.classList.remove("hidden");
    dashboardSection.classList.add("hidden");
    if (loginErrorBox) {
        loginErrorBox.textContent = errorMessage;
        loginErrorBox.classList.toggle("hidden", !errorMessage);
    }
}

function showDashboardView(email) {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    if (adminUserEmailEl) adminUserEmailEl.textContent = email;
    initDateDefaults();
}

if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        const email = loginEmailInput.value.trim();
        const password = loginPasswordInput.value;

        if (!email || !password) return;

        showLoader("ავტორიზაცია...", "მიმდინარეობს მონაცემების შემოწმება");
        if (loginErrorBox) loginErrorBox.classList.add("hidden");

        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            await verifyAdminSession(data.session);
            loginForm.reset();
        } catch (error) {
            console.error("Login error:", error);
            showLoginView("ელ-ფოსტა ან პაროლი არასწორია.");
        } finally {
            hideLoader();
        }
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
        await supabase.auth.signOut();
        showLoginView();
    });
}

// =========================================================
// TABS
// =========================================================
tabButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        tabButtons.forEach(b => b.classList.toggle("active", b === btn));
        tabPanels.forEach(p => p.classList.toggle("active", p.id === target));
    });
});

function initDateDefaults() {
    const today = getTodayString();
    const year = today.split("-")[0];
    if (newsDateInput) {
        newsDateInput.min = `${year}-01-01`;
        newsDateInput.max = today;
        if (!newsDateInput.value) newsDateInput.value = today;
    }
    if (galleryDateInput && !galleryDateInput.value) {
        galleryDateInput.value = today;
    }
}

// =========================================================
// SECTION 1: NEWS CRUD
// =========================================================
async function loadNews() {
    if (!newsListEl) return;

    const { data, error } = await supabase
        .from("news")
        .select("*")
        .order("date", { ascending: false });

    if (error) {
        console.error("Load news error:", error);
        newsListEl.innerHTML = `<p class="admin-empty">სიახლეების ჩატვირთვა ვერ მოხერხდა.</p>`;
        return;
    }

    allNews = data || [];
    renderNewsList(newsSearchInput?.value || "");
}

function renderNewsList(query = "") {
    const q = query.trim().toLowerCase();
    const filtered = q
        ? allNews.filter(n =>
            (n.title || "").toLowerCase().includes(q) ||
            (n.description || "").toLowerCase().includes(q)
        )
        : allNews;

    if (!filtered.length) {
        newsListEl.innerHTML = `<p class="admin-empty">სიახლეები ვერ მოიძებნა.</p>`;
        return;
    }

    newsListEl.innerHTML = filtered.map(item => `
        <div class="admin-item-card" data-id="${item.id}">
            <div class="admin-item-thumb">
                ${item.image
                    ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}">`
                    : `<span>ფოტო არ არის</span>`}
            </div>
            <div class="admin-item-info">
                <span class="admin-item-date">${escapeHtml(formatGeorgianDate(item.date))}</span>
                <h4>${escapeHtml(item.title)}</h4>
                <p>${escapeHtml(item.description)}</p>
            </div>
            <div class="admin-item-actions">
                <button type="button" class="btn-secondary btn-sm" data-action="edit-news" data-id="${item.id}">რედაქტირება</button>
                <button type="button" class="btn-danger btn-sm" data-action="delete-news" data-id="${item.id}">წაშლა</button>
            </div>
        </div>
    `).join("");
}

function resetNewsForm() {
    newsForm.reset();
    newsIdInput.value = "";
    newsDateInput.value = getTodayString();
    newsFormHeading.textContent = "ახალი სიახლის დამატება";
    newsImagePreview.style.backgroundImage = "";
    newsImagePreview.dataset.image = "";
    newsImagePreview.classList.add("hidden");
    newsCancelBtn.classList.add("hidden");
}

if (newsSearchInput) {
    newsSearchInput.addEventListener("input", e => renderNewsList(e.target.value));
}

if (newsImageInput) {
    newsImageInput.addEventListener("change", () => {
        const file = newsImageInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            newsImagePreview.style.backgroundImage = `url('${ev.target.result}')`;
            newsImagePreview.classList.remove("hidden");
        };
        reader.readAsDataURL(file);
    });
}

if (newsCancelBtn) {
    newsCancelBtn.addEventListener("click", resetNewsForm);
}

if (newsForm) {
    newsForm.addEventListener("submit", async event => {
        event.preventDefault();

        const id = newsIdInput.value.trim();
        const title = newsTitleInput.value.trim();
        const description = newsDescInput.value.trim();
        const date = newsDateInput.value;
        const file = newsImageInput.files[0];
        const existingImage = newsImagePreview.dataset.image || "";

        if (!title || !description || !date) {
            alert("გთხოვთ, შეავსოთ ყველა სავალდებულო ველი.");
            return;
        }
        if (!id && !file) {
            alert("ახალი სიახლისთვის აირჩიეთ სურათი.");
            return;
        }

        showLoader("ინახება...", id ? "სიახლე ნახლდება" : "სიახლე ემატება");

        try {
            let imageUrl = existingImage;

            if (file) {
                const uploaded = await uploadToBucket(NEWS_BUCKET, file);
                imageUrl = uploaded.publicUrl;
                if (existingImage) {
                    await removeFromBucketByUrl(NEWS_BUCKET, existingImage);
                }
            }

            if (id) {
                const { error } = await supabase
                    .from("news")
                    .update({ title, description, date, image: imageUrl })
                    .eq("id", id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from("news")
                    .insert([{ title, description, date, image: imageUrl }]);
                if (error) throw error;

                // სიახლის ფოტოს ავტომატური დამატება გალერეაში
                if (imageUrl) {
                    const { error: galleryError } = await supabase
                        .from("gallery")
                        .insert([{ image: imageUrl, caption: title, date }]);
                    if (galleryError) console.warn("Gallery auto-sync error:", galleryError);
                }
            }

            resetNewsForm();
            await Promise.all([loadNews(), loadGallery()]);
        } catch (error) {
            console.error("Save news error:", error);
            alert("შეცდომა: " + error.message);
        } finally {
            hideLoader();
        }
    });
}


if (newsListEl) {
    newsListEl.addEventListener("click", async event => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;

        const id = btn.dataset.id;
        const item = allNews.find(n => String(n.id) === String(id));
        if (!item) return;

        if (btn.dataset.action === "edit-news") {
            newsIdInput.value = item.id;
            newsTitleInput.value = item.title || "";
            newsDescInput.value = item.description || "";
            newsDateInput.value = item.date || getTodayString();
            newsFormHeading.textContent = "სიახლის რედაქტირება";
            newsCancelBtn.classList.remove("hidden");

            if (item.image) {
                newsImagePreview.style.backgroundImage = `url('${item.image}')`;
                newsImagePreview.dataset.image = item.image;
                newsImagePreview.classList.remove("hidden");
            } else {
                newsImagePreview.classList.add("hidden");
            }

            newsForm.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        if (btn.dataset.action === "delete-news") {
            if (!confirm(`ნამდვილად გსურთ სიახლის წაშლა: „${item.title}“?`)) return;

            showLoader("იშლება...", "სიახლე იშლება ბაზიდან");
            try {
                if (item.image) await removeFromBucketByUrl(NEWS_BUCKET, item.image);
                const { error } = await supabase.from("news").delete().eq("id", item.id);
                if (error) throw error;
                await loadNews();
            } catch (error) {
                console.error("Delete news error:", error);
                alert("წაშლა ვერ მოხერხდა: " + error.message);
            } finally {
                hideLoader();
            }
        }
    });
}

// =========================================================
// SECTION 2: GALLERY CRUD
// =========================================================
async function loadGallery() {
    if (!galleryListEl) return;

    const { data, error } = await supabase
        .from("gallery")
        .select("*")
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Load gallery error:", error);
        galleryListEl.innerHTML = `<p class="admin-empty">გალერეის ჩატვირთვა ვერ მოხერხდა.</p>`;
        return;
    }

    allGallery = data || [];

    if (!allGallery.length) {
        galleryListEl.innerHTML = `<p class="admin-empty">გალერეაში ფოტოები არ არის.</p>`;
        return;
    }

    galleryListEl.innerHTML = allGallery.map(item => `
        <div class="admin-gallery-card">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.caption || "ფოტო")}" loading="lazy">
            <div class="admin-gallery-meta">
                <span>${escapeHtml(item.caption || formatGeorgianDate(item.date))}</span>
                <button type="button" class="btn-danger btn-sm" data-action="delete-gallery" data-id="${item.id}">წაშლა</button>
            </div>
        </div>
    `).join("");
}

if (galleryImageInput) {
    galleryImageInput.addEventListener("change", () => {
        const files = Array.from(galleryImageInput.files || []);
        if (!files.length) {
            galleryPreview.classList.add("hidden");
            return;
        }
        const reader = new FileReader();
        reader.onload = ev => {
            galleryPreview.style.backgroundImage = `url('${ev.target.result}')`;
            galleryPreview.classList.remove("hidden");
        };
        reader.readAsDataURL(files[0]);
    });
}

if (galleryForm) {
    galleryForm.addEventListener("submit", async event => {
        event.preventDefault();
        const files = Array.from(galleryImageInput.files || []).filter(f => f.type.startsWith("image/"));
        const caption = galleryCaptionInput.value.trim();
        const date = galleryDateInput.value || getTodayString();

        if (!files.length) {
            alert("გთხოვთ, აირჩიოთ მინიმუმ ერთი ფოტო.");
            return;
        }

        try {
            for (let i = 0; i < files.length; i++) {
                showLoader("იტვირთება...", `ფოტო ${i + 1} / ${files.length}`);
                const uploaded = await uploadToBucket(GALLERY_BUCKET, files[i]);
                const { error } = await supabase
                    .from("gallery")
                    .insert([{ image: uploaded.publicUrl, caption: caption || null, date }]);
                if (error) throw error;
            }

            galleryForm.reset();
            galleryDateInput.value = getTodayString();
            galleryPreview.classList.add("hidden");
            await loadGallery();
        } catch (error) {
            console.error("Gallery upload error:", error);
            alert("ატვირთვა ვერ მოხერხდა: " + error.message);
        } finally {
            hideLoader();
        }
    });
}


if (galleryListEl) {
    galleryListEl.addEventListener("click", async event => {
        const btn = event.target.closest('button[data-action="delete-gallery"]');
        if (!btn) return;

        const item = allGallery.find(g => String(g.id) === String(btn.dataset.id));
        if (!item) return;
        if (!confirm("ნამდვილად გსურთ ამ ფოტოს წაშლა?")) return;

        showLoader("იშლება...", "ფოტო იშლება გალერეიდან");
        try {
            if (item.image) await removeFromBucketByUrl(GALLERY_BUCKET, item.image);
            const { error } = await supabase.from("gallery").delete().eq("id", item.id);
            if (error) throw error;
            await loadGallery();
        } catch (error) {
            console.error("Gallery delete error:", error);
            alert("წაშლა ვერ მოხერხდა: " + error.message);
        } finally {
            hideLoader();
        }
    });
}

// =========================================================
// SECTION 3: CLUBS & CLUB PHOTOS CRUD
// =========================================================
async function loadClubs() {
    if (!clubsListEl) return;

    const { data: clubsData, error } = await supabase
        .from("clubs")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

    if (error) {
        console.error("Load clubs error:", error);
        clubsListEl.innerHTML = `<p class="admin-empty">კლუბების ჩატვირთვა ვერ მოხერხდა.</p>`;
        return;
    }

    allClubs = clubsData || [];

    if (!allClubs.length) {
        clubsListEl.innerHTML = `<p class="admin-empty">კლუბები ჯერ არ არის დამატებული.</p>`;
        return;
    }

    const { data: allPhotos } = await supabase
        .from("club_photos")
        .select("*")
        .order("created_at", { ascending: true });

    const photosByClub = {};
    (allPhotos || []).forEach(p => {
        if (!photosByClub[p.club_id]) photosByClub[p.club_id] = [];
        photosByClub[p.club_id].push(p);
    });

    clubsListEl.innerHTML = allClubs.map(club => {
        const photos = photosByClub[club.id] || [];
        return `
            <div class="admin-club-card" data-club-id="${club.id}">
                <div class="admin-club-top">
                    <div class="admin-item-thumb">
                        ${club.logo
                            ? `<img src="${escapeHtml(club.logo)}" alt="${escapeHtml(club.name)}">`
                            : `<span>ლოგო</span>`}
                    </div>
                    <div class="admin-item-info">
                        <h4>${escapeHtml(club.name)}</h4>
                        <p>${escapeHtml(club.direction || "")}${club.teacher ? ` • ხელმძღვანელი: ${escapeHtml(club.teacher)}` : ""}${club.students_count != null ? ` • ${club.students_count} მოსწავლე` : ""}</p>
                    </div>
                    <div class="admin-item-actions">
                        <button type="button" class="btn-secondary btn-sm" data-action="edit-club" data-id="${club.id}">რედაქტირება</button>
                        <button type="button" class="btn-danger btn-sm" data-action="delete-club" data-id="${club.id}">წაშლა</button>
                    </div>
                </div>
                <div class="admin-club-photos-bar">
                    <div class="admin-club-photos-header">
                        <span>შეხვედრების ფოტოები (${photos.length})</span>
                        <label class="btn-secondary btn-sm file-trigger-btn">
                            + ფოტოების დამატება
                            <input type="file" accept="image/*" multiple hidden data-action="upload-club-photos" data-id="${club.id}">
                        </label>
                    </div>
                    <div class="admin-club-photos-grid">
                        ${photos.map(photo => `
                            <div class="admin-club-photo-tile">
                                <img src="${escapeHtml(photo.image)}" alt="club photo" loading="lazy">
                                <button type="button" class="tile-delete-btn" data-action="delete-club-photo" data-photo-id="${photo.id}" data-photo-url="${escapeHtml(photo.image)}" title="წაშლა">×</button>
                            </div>
                        `).join("")}
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

function resetClubForm() {
    clubForm.reset();
    clubIdInput.value = "";
    clubSortOrderInput.value = allClubs.length;
    clubFormHeading.textContent = "ახალი კლუბის დამატება";
    clubLogoPreview.style.backgroundImage = "";
    clubLogoPreview.dataset.image = "";
    clubLogoPreview.classList.add("hidden");
    clubCancelBtn.classList.add("hidden");
}

if (clubLogoInput) {
    clubLogoInput.addEventListener("change", () => {
        const file = clubLogoInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            clubLogoPreview.style.backgroundImage = `url('${ev.target.result}')`;
            clubLogoPreview.classList.remove("hidden");
        };
        reader.readAsDataURL(file);
    });
}

if (clubCancelBtn) {
    clubCancelBtn.addEventListener("click", resetClubForm);
}

if (clubForm) {
    clubForm.addEventListener("submit", async event => {
        event.preventDefault();

        const id = clubIdInput.value.trim();
        const name = clubNameInput.value.trim();
        const direction = clubDirectionInput.value.trim() || null;
        const teacher = clubTeacherInput.value.trim() || null;
        const description = clubDescriptionInput.value.trim() || null;
        const activities = clubActivitiesInput.value.trim() || null;
        const studentsVal = clubStudentsInput.value.trim();
        const students_count = studentsVal === "" ? null : Number(studentsVal);
        const sort_order = Number(clubSortOrderInput.value) || 0;
        const logoFile = clubLogoInput.files[0];
        const existingLogo = clubLogoPreview.dataset.image || null;

        if (!name) {
            alert("გთხოვთ, შეიყვანოთ კლუბის დასახელება.");
            return;
        }

        showLoader("ინახება...", id ? "კლუბი ნახლდება" : "კლუბი ემატება");
        try {
            let logoUrl = existingLogo;

            if (logoFile) {
                const uploaded = await uploadToBucket(CLUB_LOGO_BUCKET, logoFile);
                logoUrl = uploaded.publicUrl;
                if (existingLogo) {
                    await removeFromBucketByUrl(CLUB_LOGO_BUCKET, existingLogo);
                }
            }

            const payload = {
                name,
                direction,
                students_count,
                teacher,
                description,
                activities,
                logo: logoUrl,
                sort_order
            };

            if (id) {
                const { error } = await supabase.from("clubs").update(payload).eq("id", id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from("clubs").insert([payload]);
                if (error) throw error;
            }

            resetClubForm();
            await loadClubs();
        } catch (error) {
            console.error("Save club error:", error);
            alert("კლუბის შენახვა ვერ მოხერხდა: " + error.message);
        } finally {
            hideLoader();
        }
    });
}

if (clubsListEl) {
    clubsListEl.addEventListener("click", async event => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;

        const action = btn.dataset.action;

        if (action === "edit-club") {
            const club = allClubs.find(c => String(c.id) === String(btn.dataset.id));
            if (!club) return;

            clubIdInput.value = club.id;
            clubNameInput.value = club.name || "";
            clubDirectionInput.value = club.direction || "";
            clubStudentsInput.value = club.students_count ?? "";
            clubTeacherInput.value = club.teacher || "";
            clubDescriptionInput.value = club.description || "";
            clubActivitiesInput.value = club.activities || "";
            clubSortOrderInput.value = club.sort_order ?? 0;
            clubFormHeading.textContent = "კლუბის რედაქტირება";
            clubCancelBtn.classList.remove("hidden");

            if (club.logo) {
                clubLogoPreview.style.backgroundImage = `url('${club.logo}')`;
                clubLogoPreview.dataset.image = club.logo;
                clubLogoPreview.classList.remove("hidden");
            } else {
                clubLogoPreview.classList.add("hidden");
            }

            clubForm.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        if (action === "delete-club") {
            const club = allClubs.find(c => String(c.id) === String(btn.dataset.id));
            if (!club) return;
            if (!confirm(`ნამდვილად გსურთ კლუბის წაშლა: „${club.name}“?`)) return;

            showLoader("იშლება...", "კლუბი და მისი ფოტოები იშლება");
            try {
                const { data: photos } = await supabase
                    .from("club_photos")
                    .select("image")
                    .eq("club_id", club.id);

                for (const photo of photos || []) {
                    if (photo.image) await removeFromBucketByUrl(CLUB_PHOTO_BUCKET, photo.image);
                }
                if (club.logo) await removeFromBucketByUrl(CLUB_LOGO_BUCKET, club.logo);

                const { error } = await supabase.from("clubs").delete().eq("id", club.id);
                if (error) throw error;
                await loadClubs();
            } catch (error) {
                console.error("Delete club error:", error);
                alert("კლუბის წაშლა ვერ მოხერხდა: " + error.message);
            } finally {
                hideLoader();
            }
        }

        if (action === "delete-club-photo") {
            if (!confirm("წავშალოთ ეს ფოტო?")) return;
            showLoader("იშლება...", "ფოტო იშლება");
            try {
                await removeFromBucketByUrl(CLUB_PHOTO_BUCKET, btn.dataset.photoUrl);
                const { error } = await supabase
                    .from("club_photos")
                    .delete()
                    .eq("id", btn.dataset.photoId);
                if (error) throw error;
                await loadClubs();
            } catch (error) {
                console.error("Delete club photo error:", error);
                alert("ფოტოს წაშლა ვერ მოხერხდა: " + error.message);
            } finally {
                hideLoader();
            }
        }
    });

    clubsListEl.addEventListener("change", async event => {
        const input = event.target.closest('input[data-action="upload-club-photos"]');
        if (!input) return;

        const clubId = input.dataset.id;
        const files = Array.from(input.files || []).filter(f => f.type.startsWith("image/"));
        if (!clubId || !files.length) return;

        showLoader("იტვირთება...", `იტვირთება ${files.length} ფოტო`);
        try {
            for (const file of files) {
                const uploaded = await uploadToBucket(CLUB_PHOTO_BUCKET, file, clubId);
                const { error } = await supabase
                    .from("club_photos")
                    .insert([{ club_id: clubId, image: uploaded.publicUrl }]);
                if (error) {
                    await supabase.storage.from(CLUB_PHOTO_BUCKET).remove([uploaded.filePath]);
                    throw error;
                }
            }
            await loadClubs();
        } catch (error) {
            console.error("Upload club photos error:", error);
            alert("ფოტოების ატვირთვა ვერ მოხერხდა: " + error.message);
        } finally {
            hideLoader();
        }
    });
}

async function compressImageToWebP(file, maxWidth = 1600, quality = 0.82) {
    if (!file || !file.type.startsWith("image/") || file.type === "image/svg+xml") {
        return file;
    }

    return new Promise(resolve => {
        const img = new Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(url);
            let { width, height } = img;

            if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, width, height);

            canvas.toBlob(blob => {
                if (!blob) return resolve(file);
                const newName = file.name.replace(/\.[^.]+$/, "") + ".webp";
                resolve(new File([blob], newName, { type: "image/webp" }));
            }, "image/webp", quality);
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(file);
        };

        img.src = url;
    });
}


// =========================================================
// INIT SESSION
// =========================================================
(async function initAdmin() {
    const { data: { session } } = await supabase.auth.getSession();
    await verifyAdminSession(session);
})();