import { timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export type ProposalStatus = {
  accepted: boolean;
  acceptedAt: string | null;
};

const ROW_ID = "default";
const TABLE_NAME = "proposal_status";
const LOCAL_FALLBACK_FILE = path.join(
  process.cwd(),
  ".next",
  "cache",
  "proposal-status.json",
);

declare global {
  var __proposalStatusFallback: ProposalStatus | undefined;
}

function getSupabaseConfig(): { url: string; serviceRoleKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url: url.replace(/\/+$/, ""), serviceRoleKey };
}

function jsonNoStore(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

async function readLocalFallback(): Promise<ProposalStatus> {
  if (globalThis.__proposalStatusFallback) {
    return globalThis.__proposalStatusFallback;
  }

  try {
    const raw = await readFile(LOCAL_FALLBACK_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<ProposalStatus>;
    const normalized: ProposalStatus = {
      accepted: Boolean(parsed.accepted),
      acceptedAt:
        typeof parsed.acceptedAt === "string" ? parsed.acceptedAt : null,
    };
    globalThis.__proposalStatusFallback = normalized;
    return normalized;
  } catch {
    const initial: ProposalStatus = { accepted: false, acceptedAt: null };
    globalThis.__proposalStatusFallback = initial;
    return initial;
  }
}

async function writeLocalFallback(status: ProposalStatus): Promise<void> {
  globalThis.__proposalStatusFallback = status;
  try {
    await mkdir(path.dirname(LOCAL_FALLBACK_FILE), { recursive: true });
    await writeFile(LOCAL_FALLBACK_FILE, JSON.stringify(status), "utf8");
  } catch {
    // Ignore read-only filesystem errors in serverless/edge previews
  }
}

type SupabaseRow = {
  id?: string;
  accepted?: boolean;
  accepted_at?: string | null;
};

async function readSupabaseStatus(config: {
  url: string;
  serviceRoleKey: string;
}): Promise<ProposalStatus> {
  const endpoint = `${config.url}/rest/v1/${TABLE_NAME}?id=eq.${ROW_ID}&select=accepted,accepted_at&limit=1`;
  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      apikey: config.serviceRoleKey,
      Authorization: `Bearer ${config.serviceRoleKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Supabase GET failed: ${res.status}`);
  }

  const rows = (await res.json()) as SupabaseRow[];
  const row = rows[0];
  if (!row) {
    return { accepted: false, acceptedAt: null };
  }

  return {
    accepted: Boolean(row.accepted),
    acceptedAt: row.accepted_at ?? null,
  };
}

async function upsertSupabaseStatus(
  config: { url: string; serviceRoleKey: string },
  next: ProposalStatus,
): Promise<ProposalStatus> {
  const endpoint = `${config.url}/rest/v1/${TABLE_NAME}?on_conflict=id`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: config.serviceRoleKey,
      Authorization: `Bearer ${config.serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify({
      id: ROW_ID,
      accepted: next.accepted,
      accepted_at: next.acceptedAt,
      updated_at: new Date().toISOString(),
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Supabase UPSERT failed: ${res.status}`);
  }

  const rows = (await res.json()) as SupabaseRow[];
  const row = rows[0];
  return {
    accepted: Boolean(row?.accepted ?? next.accepted),
    acceptedAt: row?.accepted_at ?? next.acceptedAt,
  };
}

function verifyResetSecret(provided: string | null): boolean {
  const expected = process.env.PROPOSAL_RESET_SECRET?.trim();
  if (!expected || !provided) return false;

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided.trim(), "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}

export async function GET() {
  try {
    const supabase = getSupabaseConfig();
    const status = supabase
      ? await readSupabaseStatus(supabase)
      : await readLocalFallback();

    return jsonNoStore(status);
  } catch (error) {
    console.error("[api/proposal GET]", error);
    return jsonNoStore(
      { error: "Erro ao consultar estado da confirmação." },
      500,
    );
  }
}

export async function POST() {
  try {
    const supabase = getSupabaseConfig();
    const current = supabase
      ? await readSupabaseStatus(supabase)
      : await readLocalFallback();

    // Preserva a data original caso já tenha sido confirmado anteriormente
    if (current.accepted && current.acceptedAt) {
      return jsonNoStore(current);
    }

    const nextStatus: ProposalStatus = {
      accepted: true,
      acceptedAt: new Date().toISOString(),
    };

    if (supabase) {
      const saved = await upsertSupabaseStatus(supabase, nextStatus);
      return jsonNoStore(saved);
    }

    await writeLocalFallback(nextStatus);
    return jsonNoStore(nextStatus);
  } catch (error) {
    console.error("[api/proposal POST]", error);
    return jsonNoStore(
      { error: "Erro ao registrar confirmação." },
      500,
    );
  }
}

export async function DELETE(request: Request) {
  let providedSecret = request.headers.get("x-reset-secret");

  if (!providedSecret) {
    try {
      const body = (await request.json()) as { secret?: unknown };
      if (typeof body?.secret === "string") {
        providedSecret = body.secret;
      }
    } catch {
      // Body is optional when x-reset-secret header is used
    }
  }

  if (!verifyResetSecret(providedSecret)) {
    return jsonNoStore({ error: "Unauthorized" }, 401);
  }

  try {
    const resetStatus: ProposalStatus = {
      accepted: false,
      acceptedAt: null,
    };

    const supabase = getSupabaseConfig();
    if (supabase) {
      const saved = await upsertSupabaseStatus(supabase, resetStatus);
      return jsonNoStore(saved);
    }

    await writeLocalFallback(resetStatus);
    return jsonNoStore(resetStatus);
  } catch (error) {
    console.error("[api/proposal DELETE]", error);
    return jsonNoStore(
      { error: "Erro ao resetar confirmação." },
      500,
    );
  }
}
