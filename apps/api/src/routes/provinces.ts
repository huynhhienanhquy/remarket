import { Router } from "express";
import { PROVINCES } from "@remarket/shared";
import type { Province } from "@remarket/shared";
import { prisma } from "../utils/prisma.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { ok } from "../shared/api-response.js";
import { publicLookup } from "../shared/public-lookup.js";

/**
 * Geography lookup used by every listing/profile form (detail-project 9.4).
 *
 * The seed mirrors the versioned shared dataset into `Province`. An empty
 * table falls back to that same dataset so a fresh development database keeps
 * serving the canonical `{ code, name }` values before seeding.
 */

const router = Router();

// Reference data is seed-managed and independent of account and marketplace changes.
const publicProvinces = publicLookup(async (): Promise<Province[]> => {
  const rows = await prisma.province.findMany({
    select: { code: true, name: true },
    orderBy: [{ name: "asc" }, { code: "asc" }],
  });
  return rows.length > 0 ? rows : PROVINCES.map(({ code, name }) => ({ code, name }));
}, 5 * 60_000);

router.get("/", asyncHandler(async (_req, res) => ok(res, await publicProvinces.read())));

export { router as provincesRouter };
