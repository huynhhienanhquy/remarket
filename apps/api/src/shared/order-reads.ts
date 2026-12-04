import { Prisma } from "@prisma/client";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "../utils/prisma.js";
import { toOrderListSnapshot, toSellerSummary } from "./dto-mappers.js";
import type { OrderListFields, SellerProfile } from "./dto-mappers.js";
import { offsetOf } from "./pagination.js";
import type { PageParams } from "./pagination.js";

type OrderListRow = OrderListFields & {
  total: bigint;
  role: "buyer" | "seller";
  counterpartId: string;
  fullName: string;
  avatarUrl: string | null;
  provinceCode: string | null;
  joinedAt: Date;
  counterpartStatus: SellerProfile["status"];
  emailVerifiedAt: Date | null;
  rating: number | null;
  reviewCount: bigint;
  completedSalesCount: bigint;
};

/** Count and page in one snapshot. Only orders on this page load items and reputation. */
export async function readOrders(userId: string, role: "buyer" | "seller", paging: PageParams, status?: OrderStatus) {
  const participant = role === "seller" ? Prisma.sql`o."sellerId"` : Prisma.sql`o."buyerId"`;
  const filter = Prisma.sql`${participant} = ${userId}${status ? Prisma.sql` AND o.status = ${status}::"OrderStatus"` : Prisma.empty}`;
  const rows = await prisma.$queryRaw<Array<OrderListRow | { id: null; total: bigint }>>`
    WITH page AS MATERIALIZED (
      SELECT o.id, o.code, o.status, o."deliveryMethod", o."totalAmount", o."createdAt", o."expiresAt",
        CASE WHEN o."sellerId" = ${userId} THEN 'seller' ELSE 'buyer' END AS role,
        CASE WHEN o."sellerId" = ${userId} THEN o."buyerId" ELSE o."sellerId" END AS "counterpartId"
      FROM "Order" o WHERE ${filter}
      ORDER BY o."createdAt" DESC, o.id DESC
      LIMIT ${paging.page_size} OFFSET ${offsetOf(paging)}
    ), counterparties AS (SELECT DISTINCT "counterpartId" AS id FROM page), reputation AS (
      SELECT c.id, reviews.rating, reviews.count AS "reviewCount", sales.count AS "completedSalesCount"
      FROM counterparties c
      CROSS JOIN LATERAL (
        SELECT AVG(rating)::double precision AS rating, COUNT(*) AS count FROM "Review"
        WHERE "reviewedUserId" = c.id AND "hiddenAt" IS NULL
      ) reviews
      CROSS JOIN LATERAL (
        SELECT COUNT(*) AS count FROM "Order" WHERE "sellerId" = c.id AND status = 'COMPLETED'
      ) sales
    )
    SELECT totals.total, p.id, p.code, p.status::text AS status, p.role,
      p."deliveryMethod"::text AS "deliveryMethod", p."totalAmount", p."createdAt", p."expiresAt",
      u.id AS "counterpartId", u."fullName", u."avatarUrl", u."provinceCode", u."joinedAt",
      u.status::text AS "counterpartStatus", u."emailVerifiedAt", r.rating, r."reviewCount", r."completedSalesCount",
      COALESCE(items.data, '[]'::jsonb) AS items
    FROM (SELECT COUNT(*) AS total FROM "Order" o WHERE ${filter}) totals
    LEFT JOIN page p ON true
    LEFT JOIN "User" u ON u.id = p."counterpartId"
    LEFT JOIN reputation r ON r.id = p."counterpartId"
    LEFT JOIN LATERAL (
      SELECT jsonb_agg(jsonb_build_object(
        'id', i.id, 'productId', i."productId", 'titleSnapshot', i."titleSnapshot",
        'conditionSnapshot', i."conditionSnapshot", 'imagePathSnapshot', i."imagePathSnapshot",
        'imageUrl', i."imageUrl", 'price', i.price::text, 'sortOrder', i."sortOrder"
      ) ORDER BY i."sortOrder") AS data
      FROM "OrderItem" i WHERE i."orderId" = p.id
    ) items ON true
    ORDER BY p."createdAt" DESC, p.id DESC
  `;
  const items = rows.filter((row): row is OrderListRow => row.id !== null).map((row) => (
    toOrderListSnapshot(row, row.role, toSellerSummary({
      id: row.counterpartId, fullName: row.fullName, avatarUrl: row.avatarUrl, provinceCode: row.provinceCode,
      joinedAt: row.joinedAt, status: row.counterpartStatus, emailVerifiedAt: row.emailVerifiedAt,
    }, {
      rating: row.rating === null ? null : Math.round(row.rating * 10) / 10,
      review_count: Number(row.reviewCount), completed_sales_count: Number(row.completedSalesCount),
    }))
  ));
  return { items, total: Number(rows[0]?.total ?? 0) };
}
