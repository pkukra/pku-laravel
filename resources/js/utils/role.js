import { usePage } from "@inertiajs/react";

// superadmin selalu lolos, sama seperti middleware CheckRole di backend
function useHasRole(roles) {
    const role = usePage().props?.auth?.user?.role?.name;
    return role === "superadmin" || roles.includes(role);
}

// Kode penyakit & tindakan, data Perawatan, ubah SEP
export function useIsKoder() {
    return useHasRole(["koder"]);
}

// Grouping, final, kirim & cetak klaim
export function useCanProsesKlaim() {
    return useHasRole(["koder", "klaim", "dokter"]);
}
