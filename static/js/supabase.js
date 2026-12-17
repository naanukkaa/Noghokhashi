import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabaseUrl = "https://njndhusnhztgfffjyqak.supabase.co";
const supabaseKey = "sb_publishable_g6Xn43DRWYq801A8-rnOzA_hbB1epHv";


export const supabase = createClient(supabaseUrl, supabaseKey);

export function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function getStoragePathFromUrl(url, bucketName) {
    if (!url || !bucketName) return null;
    try {
        const marker = `/${bucketName}/`;
        const index = url.indexOf(marker);
        if (index === -1) return null;
        return decodeURIComponent(url.substring(index + marker.length).split("?")[0]);
    } catch (error) {
        console.error("Storage path parse error:", error);
        return null;
    }
}

export function formatGeorgianDate(dateString) {
    if (!dateString) return "";
    const parts = String(dateString).split("-");
    if (parts.length !== 3) return dateString;
    const months = [
        "იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი",
        "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"
    ];
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (monthIndex < 0 || monthIndex > 11 || Number.isNaN(day)) return dateString;
    return `${day} ${months[monthIndex]}, ${year}`;
}