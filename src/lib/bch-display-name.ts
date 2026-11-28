/**
 * Display-only formatting for BCH candidate names across Đoàn and Hội congresses.
 * Keep the original full_name unchanged in forms, exports and Supabase records.
 * Use Unicode-aware Vietnamese casing so accents (đ, ễ, ộ...) are preserved.
 */
export function formatBchCandidateName(name:string|null|undefined):string{
 return (name??"").normalize("NFC").trim().replace(/\s+/g," ").toLocaleUpperCase("vi-VN");
}
