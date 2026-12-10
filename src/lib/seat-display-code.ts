/**
 * Read-only seat label for delegates and check-in staff.
 * Database/RPC/export seat codes remain unchanged and keep their zone identifier.
 *
 * G-G-01 => G-01; VIP-A-05 => A-05.
 * Unknown or custom seat codes are preserved rather than guessed.
 */
export function displaySeatCode(code:string|null|undefined):string{
 if(!code)return "";
 const value=code.trim();
 const match=/^(?:[A-Za-z0-9_]+-)+([A-Za-z]{1,2})-(\d{1,4}(?:-\d+)?)$/.exec(value);
 return match?match[1].toUpperCase()+"-"+match[2]:value;
}
