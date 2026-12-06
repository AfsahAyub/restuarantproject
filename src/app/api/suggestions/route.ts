import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";

const categories = ["Menu", "Website", "Service", "Other"];

export async function POST(request: Request) {
  let body: { category?: string; message?: string; name?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const category = String(body.category || "");
  const message = String(body.message || "").trim();
  let name = String(body.name || "").trim().slice(0, 60);

  if (!categories.includes(category)) {
    return NextResponse.json(
      { message: "Please choose a category." },
      { status: 400 }
    );
  }

  if (message.length < 10 || message.length > 1000) {
    return NextResponse.json(
      { message: "Your suggestion must be between 10 and 1000 characters." },
      { status: 400 }
    );
  }

  let userId: string | null = null;
  let email: string | null = null;

  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (session?.user) {
      userId = session.user.id;
      email = session.user.email || null;
      name = name || String(session.user.name || "");
    }
  } catch {
    // guests can also send suggestions
  }

  try {
    await pool.query(
      `INSERT INTO public.suggestions (user_id, name, email, category, message)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, name || null, email, category, message]
    );

    return NextResponse.json(
      { message: "Thank you! Your suggestion has been received." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Suggestion error:", error);
    return NextResponse.json(
      { message: "Unable to send your suggestion right now." },
      { status: 500 }
    );
  }
}