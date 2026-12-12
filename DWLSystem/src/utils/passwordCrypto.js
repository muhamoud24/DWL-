export async function createSaltedHash(password) {
  const saltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(saltBytes);
  const salt = Array.from(saltBytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const passwordHash = await hashWithSalt(password, salt);
  return { salt, passwordHash };
}

export async function hashWithSalt(password, salt) {
  const encodedData = new TextEncoder().encode(`${salt}:${password}`);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", encodedData);
  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifySaltedPassword(enteredPassword, salt, storedHash) {
  const candidateHash = await hashWithSalt(enteredPassword, salt);
  return candidateHash === storedHash;
}