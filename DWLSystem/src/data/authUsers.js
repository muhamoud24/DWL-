const PASSWORD_HASH_ITERATIONS = 310_000;

function encodeBase64(bytes) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function decodeBase64(value) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

export async function derivePasswordHash(password, salt) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Secure password hashing is unavailable in this browser.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: decodeBase64(salt),
      iterations: PASSWORD_HASH_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return encodeBase64(new Uint8Array(bits));
}

export async function createPasswordVerifier(password) {
  if (password.length < 12) {
    throw new Error("Passwords must contain at least 12 characters.");
  }

  const salt = encodeBase64(crypto.getRandomValues(new Uint8Array(16)));
  return {
    salt,
    passwordHash: await derivePasswordHash(password, salt),
  };
}
