# Connect any frontend

```js
const API_BASE = 'http://localhost:3000/api';
async function api(path, {method='GET',body,token,orderToken}={}) {
  const res=await fetch(API_BASE+path, {
    method, credentials:'include',
    headers:{...(body ? {'Content-Type':'application/json'}:{}),
      ...(token ? {Authorization:'Bearer '+token}:{}),
      ...(orderToken ? {'X-Order-Token':orderToken}:{})},
    ...(body ? {body:JSON.stringify(body)}:{})
  });
  const data=await res.json();
  if(!res.ok) throw new Error(data.error?.message || 'Request failed');
  return data;
}
const categories=await api('/categories');
const brands=await api('/brands');
const grid=await api('/products?limit=24&sort=featured');
// Request the next page using its opaque next_cursor; preserve original filters.
const next=grid.next_cursor && await api('/products?cursor='+encodeURIComponent(grid.next_cursor));
const search=await api('/search?q='+encodeURIComponent('example'));
const detail=await api('/products/'+encodeURIComponent('demo-product-1'));
const settings=await api('/settings');
```

Set ALLOWED_ORIGINS to the exact origin of your frontend, including the port in development. CORS is not authorization; admin routes still require JWT/role permission. For a mobile client use customer Bearer tokens. Web clients can use HttpOnly cookies with credentials:include; do not store auth tokens in localStorage. Cookie writes require the browser's allowed Origin header. Separate cross-site production frontend/API origins require HTTPS and deliberate COOKIE_SAME_SITE=none.

```js
await api('/auth/register',{method:'POST',body:{name:'New customer',email:'customer@example.invalid',password:'Choose-your-own-long-password'}});
await api('/auth/login',{method:'POST',body:{email:'customer@example.invalid',password:'Choose-your-own-long-password'}});
const account=await api('/account/me'); // HttpOnly session cookie
const addresses=await api('/account/addresses');
const accountOrders=await api('/account/orders');
```

These are illustrative inputs, never seeded accounts. The server requires 12+ password characters and limits UTF-8 byte length to 72. Registration/login return {customer,token}; render profile data as text. Logout invalidates old sessions. Signup does not automatically claim previous guest orders.

```js
const items=[{productId:1,qty:2}]; // optional variantId if enabled
const quote=await api('/cart/quote',{method:'POST',body:{items,area:'Configured area'}});
const checkoutRequest={
  idempotencyKey:crypto.randomUUID(),items,payment_method:'COD',
  customer:{name:'Customer name',phone:'+12345678901',
    address:{country:'Your country',region:'Your region',area:'Configured area',street:'Street',building:'1',postal_code:'A1 2BC'}}
};
// Keep this SAME request/key if retrying an unchanged checkout.
const placed=await api('/checkout',{method:'POST',body:checkoutRequest});
const tracked=await api('/orders/'+encodeURIComponent(placed.order.order_number),{orderToken:placed.tracking_token});
```

Never submit authoritative prices, tax, fees or discount amounts. Price snapshots/quotes are strings using configured currency precision. Show free-delivery remainder, eligibility and estimates from API results; do not invent delivery guarantees. Out-of-stock products stay visible with disabled purchase controls; archived/unlisted products are excluded publicly. Render descriptions from the correct locale and preserve image alt text. Use textContent or a maintained sanitizer for rich content; do not insert raw API strings with innerHTML.

ONLINE payment uses the same checkout body with payment_method:'ONLINE'. Redirect to placed.payment.redirect_url only when returned. After a real gateway returns, POST /payments/verify with order_number and owner JWT or X-Order-Token; the backend verifies gateway state. Never trust redirect query parameters as proof of payment. Mock redirect URLs are development instructions; authenticated admin simulation is required. Save guest tracking tokens securely and never publish them in analytics/logs.

```js
const login=await api('/admin/auth/login',{method:'POST',body:{email:'your-admin-email',password:'your-chosen-password'}});
const adminToken=login.token; // keep in memory
const products=await api('/admin/products',{token:adminToken});
// Preview a selected file in the browser before uploading.
// FileReader.readAsDataURL(file) yields dataUri after you enforce a 4MB client limit.
const image=await api('/admin/images',{method:'POST',token:adminToken,body:{data:dataUri,purpose:'product'}});
// Store image.url in product.images; do not pass the Cloudinary secret to this frontend.
```

No frontend is bundled. Use API_REFERENCE.md and ADMIN_API_REFERENCE.md for complete request definitions, route-by-route errors and role boundaries. Product/category/brand PUT and address PATCH currently require complete replacement inputs rather than sparse patches; retain existing values while editing. Product archive keeps historical references. Admin media deletion is an explicit cleanup step after references are removed.
