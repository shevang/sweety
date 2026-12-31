import type { NextRequest } from "next/server";
import { getReadingsPage } from "@/lib/queries";
import { getUser } from "@/lib/session";

const DEFAULT_LIMIT = 31;
const MAX_LIMIT = 100;
const MAX_PAGE = 1_000_000;

// Health data: never kept by browsers or anything in between.
const headers = { "Cache-Control": "private, no-store" };

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers });
}

/** A whole number from 1 to `max`, the fallback if missing, or null if invalid. */
function parseCount(text: string | null, fallback: number, max: number) {
  if (text === null) return fallback;
  if (!/^\d+$/.test(text)) return null;
  const count = Number(text);
  return count >= 1 && count <= max ? count : null;
}

/** GET /readings?page=1&limit=31: the signed-in user's readings, newest first. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const user = await getUser();
  if (!user) return fail(401, "Please sign in.");
  if (user.role !== "patient") return fail(403, "Only patients have readings.");

  const page = parseCount(searchParams.get("page"), 1, MAX_PAGE);
  if (!page) return fail(400, `page must be a whole number from 1 to ${MAX_PAGE}.`);
  const limit = parseCount(searchParams.get("limit"), DEFAULT_LIMIT, MAX_LIMIT);
  if (!limit) return fail(400, `limit must be a whole number from 1 to ${MAX_LIMIT}.`);

  const { readings, total } = await getReadingsPage(user.id, page, limit);
  return Response.json(
    {
      data: readings,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
    { headers },
  );
}
