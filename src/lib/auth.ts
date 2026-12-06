
import { SignJWT, jwtVerify } from "jose";
import {
  randomBytes,
  pbkdf2,
  timingSafeEqual,
} from "crypto";

const secret = process.env.AUTH_SECRET;

if (!secret) {
  throw new Error("AUTH_SECRET is missing in .env.local");
}

const secretKey = new TextEncoder().encode(secret);

export async function createSession() {
  return await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secretKey);
}

export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const iterations = 310000;

  const hash = await new Promise<Buffer>((resolve, reject) => {
    pbkdf2(password, salt, iterations, 32, "sha256", (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });

  return `pbkdf2$sha256$${iterations}$${salt}$${hash.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  try {
    const parts = storedHash.split("$");

    if (parts.length !== 5 || parts[0] !== "pbkdf2" || parts[1] !== "sha256") {
      return false;
    }

    const iterations = Number(parts[2]);
    const salt = parts[3];
    const originalHash = Buffer.from(parts[4], "hex");

    if (
      !Number.isInteger(iterations) ||
      iterations < 100000 ||
      originalHash.length !== 32 ||
      !salt
    ) {
      return false;
    }

    const newHash = await new Promise<Buffer>((resolve, reject) => {
      pbkdf2(password, salt, iterations, 32, "sha256", (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });

    return timingSafeEqual(newHash, originalHash);
  } catch {
    return false;
  }
}
