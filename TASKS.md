# Tasks

Quoting MVP. Proofs, approval and materials already exist; quotes don't yet. Each task is under about 1 hour. Work top to bottom with `/next-task`.

- [x] 1. Quote maths: pure functions in `lib/calc/quote.ts` for material cost (from saved buy prices + waste %), labour (hours × rate), markup % and tax, all in cents. Unit tests with real sign-shop numbers. *(Ask Eden first: rounding rule and whether markup applies to labour.)*
- [x] 2. Quote line schema: Zod schema in `lib/quotes/schema.ts` for a quote line (sign type, width × height mm, qty, material, vinyl m², labour hours). Unit tests for valid/invalid input.
- [x] 3. Shop pricing settings: labour rate per hour and default markup % on the Settings page. *(Ask Eden first: needs a migration adding columns to `shops`.)*
- [x] 4. Quotes table: migration for `quotes` + `quote_lines` with `shop_id`, RLS and grants, linked to a job. *(Ask Eden first: new tables.)*
- [ ] 5. Quote builder on the job page: add/edit/remove lines, live total from task 1's maths, plain-language errors.
- [ ] 6. Fill a quote from the proof: "Use proof sizes" pre-fills lines from the latest proof's signs and materials.
- [ ] 7. Quote PDF: one-page A4 quote (shop logo, customer, lines, tax, total) using the existing pdf-lib setup.
- [ ] 8. Show the quote total on the job page and jobs board card, so staff see the price next to approval status.
