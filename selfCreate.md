Data save behavior confirmed. Here's the analysis:

##र्तमान状態 (Current State)

**Data save hocche kina?** — Hocche, kintu **browser-er localStorage-e**.

`src/lib/mock/db.ts:8,18,23`-e dekha jay:
- `KEY = "medistock.mockdb.v1"` — localStorage-e save hoy
- `getDb()` — localStorage theke pore
- `saveDb()` — localStorage e likhe

**Temporary naki permanent?** — **Temporary (browser-local)**.
- Browser data/cookie clear korle data delete hoye jabe
- Incognito/private mode-e save hobe na
- Alada browser ba device theke access korle data paben na
- localStorage storage pressure-e browser mule-o mule clear korte pare

**Real database nei** — project-ti "api-ready". `src/lib/api/client.ts:8`-e dekha jay, `VITE_API_BASE_URL` set korle real backend-e call hobe, na thakle mock server (localStorage) chalbe. Frontend alada, backend swap kora jete pare UI change na kore.

## Recommended Database (Online Access-er jonno)

**PostgreSQL** — ei project-er jonno sob theke bhalo, karon:
- Data relational (medicines → batches → sales, suppliers, settings, purchase orders)
- Checkout-e stock deduction transaction-e hote hobe (ACID proyojon) — `src/lib/mock/server.ts:193-200` reference
- Multiple user (ADMIN, PHARMACIST) concurrent access
- JWT-based auth (token in localStorage, server-side validation proyojon)

**Hosting options (online access):**
1. **Supabase** — PostgreSQL + built-in Auth (JWT) + auto API. Lovable-connected project-e ekti popular pochondo.
2. **Neon** — Serverless PostgreSQL
3. **Railway / Render** — PostgreSQL + custom backend deploy

**Backend stack suggestion:** Node.js (Express/NestJS) athava Bun + PostgreSQL client. AGENTS.md-e Supabase/Drizzle er kotha ullikh ache, tai migration/schema change-er jonno Lovable editor byabohar kora uchit.

**Sonkhep:** Ekhon data temporary (localStorage). Online theke access ebong permanent save-er jonno **PostgreSQL** (Supabase/Neon/Railway) use kora valo hobe.






eoaFvQi8iTqEbDD9
medistock

• Project URL: https://lazytqkvuapzwqiuubof.supabase.co
• Publishable / Anon Key: sb_publishable_M-1dE6m2OsWJsmH5nn2wAw_vZEgTmRx
• Direct Connection String: postgresql://postgres:[YOUR-DATABASE-PASSWORD]@db.lazytqkvuapzwqiuubof.supabase.co:5432/postgres



