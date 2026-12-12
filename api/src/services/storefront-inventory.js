const db = require('../db');
const identity = require('./watch-identity');

// A model with colour SKUs carries its quantities on those SKUs. A single-item
// product carries its quantity on the parent. Never add both for the same watch.
async function listingInventory(connection = db, includeFinishes = false) {
  const finishes = includeFinishes ? `,
      COALESCE(jsonb_agg(jsonb_build_object(
        'sku',COALESCE(v.sku,p.sku),'finish',COALESCE(v.name_en,'Original finish'),
        'gender',COALESCE(v.presentation->>'gender','review'),'alsoUnisex',COALESCE(v.presentation->'alsoUnisex'='true'::jsonb,false),'quantity',item.quantity,
        'listed',p.status='ACTIVE' AND c.status='ACTIVE' AND COALESCE(v.status,'ACTIVE')='ACTIVE'
      ) ORDER BY v.storefront_index NULLS LAST,v.id) FILTER (WHERE v.status IS DISTINCT FROM 'ARCHIVED'),'[]'::jsonb) AS finishes` : '';
  const {rows} = await connection.query(`
    SELECT p.id, p.sku, p.name_en, p.status, p.created_at,
      COUNT(*) FILTER (WHERE v.status IS DISTINCT FROM 'ARCHIVED')::int AS variants,
      COUNT(*) FILTER (WHERE p.status = 'ACTIVE' AND c.status = 'ACTIVE'
        AND COALESCE(v.status, 'ACTIVE') = 'ACTIVE')::int AS active_variants,
      COUNT(*) FILTER (WHERE p.status = 'ACTIVE' AND c.status = 'ACTIVE'
        AND COALESCE(v.status, 'ACTIVE') = 'ACTIVE' AND p.stock_status = 'IN_STOCK'
        AND COALESCE(v.stock_status,'IN_STOCK') = 'IN_STOCK'
        AND (item.quantity IS NULL OR item.quantity > 0))::int AS available_variants,
      COUNT(*) FILTER (WHERE v.status IS DISTINCT FROM 'ARCHIVED'
        AND COALESCE(v.price_on_request,p.price_on_request))::int AS unpriced,
      SUM(item.quantity) FILTER (WHERE v.status IS DISTINCT FROM 'ARCHIVED') AS recorded_units,
      COUNT(*) FILTER (WHERE v.status IS DISTINCT FROM 'ARCHIVED'
        AND item.quantity IS NULL)::int AS untracked${finishes}
    FROM products p JOIN categories c ON c.id = p.category_id
    LEFT JOIN product_variants v ON v.product_id = p.id AND p.variants_enabled
    CROSS JOIN LATERAL (SELECT CASE WHEN v.id IS NULL THEN p.inventory_quantity
      ELSE v.inventory_quantity END AS quantity) item
    WHERE p.deleted_at IS NULL AND p.status <> 'ARCHIVED'
    GROUP BY p.id ORDER BY p.id`);
  return rows.map(row => ({...row, name_en:identity.publicName(row.sku,row.name_en), recorded_units: row.recorded_units === null ? null : Number(row.recorded_units)}));
}

function totals(rows) {
  const sum = key => rows.reduce((count, row) => count + (row[key] ?? 0), 0);
  return {
    models: rows.length, total: sum('variants'), listed: sum('active_variants'),
    live: sum('available_variants'), untracked: sum('untracked'),
    recorded_units: rows.some(row => row.recorded_units !== null) ? sum('recorded_units') : null
  };
}
module.exports = {listingInventory, totals};
