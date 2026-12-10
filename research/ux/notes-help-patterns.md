# Notes: in-app help patterns for non-technical users (phone/tablet, Tailwind React)

Verified = page fetched this session. "Unverified" = from general knowledge, not fetched; check before citing.

## Toggletips vs tooltips (contextual "?")
- Hover tooltips work badly on touch: focus and activation coincide, so the tip flashes only while pressing. Toggletips open on click/tap and work for touch, mouse and keyboard. https://inclusive-components.design/tooltips-toggletips/
- Toggletip implementation: a real `<button type="button">`, text injected into an empty `role="status"` live region on click, closes on Escape, blur or outside click. Do NOT use `aria-describedby` on the toggletip button (screen readers hear the content before pressing). Same source.
- Tooltips are a last resort: prefer a permanently visible label. Avoid the `title` attribute (not keyboard accessible). Keep links/buttons out of tips; use a dialog or popover for those. Same source.
- Pitfall: icon-only controls. The same source suggests text labels for new users, streamlining to icons later. For trade users: label "Help" next to the "?" where space allows, and make the tap target at least 44px (unverified WCAG 2.5.5 / Apple HIG figure).
- Recommendation: one `<HelpTip>` component = a "?" button that opens a small popover on tap (toggletip). Use it only for "why do we ask this?" text; never hide required information in it.

## Required vs optional fields
- GOV.UK: mark each optional field with "(optional)" in the label (in the legend for radios/checkboxes). Do not use asterisks for required fields. https://design-system.service.gov.uk/patterns/question-pages/
- W3C WAI: state requirements in text before the form ("All fields marked 'required' must be completed") and put the requirement in the label text. If you use an asterisk, explain it in plain text. https://www.w3.org/WAI/tutorials/forms/instructions/
- NN/g's required-fields article returned 404 and was not read. Don't cite it from this research.
- Recommendation: forms where most fields are required should mark the few optional ones "(optional)". No asterisks, so no legend to explain. Also set `required`/`aria-required` and write errors as "Enter the customer's name".

## Inline hints and labels
- Visible label above the input, short, sentence case, no colon. Placeholder is not a label, hint or example. https://design-system.service.gov.uk/components/text-input/
- Hint text: one short sentence, no links, visible under the label and linked via `aria-describedby`. Anything longer goes to a separate explanation or toggletip. Same source.
- Placeholders vanish on typing, have low contrast, and are not labels. https://www.w3.org/WAI/tutorials/forms/instructions/
- Recommendation: `<Field label hint optional error>` wrapper that wires ids and `aria-describedby` automatically. Plain-language labels ("Job address", not "Site location").

## Empty states
- Never leave a blank container. Don't show "nothing found" while still loading. Say what the area is for, how it fills up, and give a primary button that starts the task, plus a "Learn more" link if needed. https://www.nngroup.com/articles/empty-state-interface-design/
- Recommendation: every list gets "No jobs yet. A job holds the quote, the photos and the customer sign-off." + [Add your first job]. Show a skeleton while loading, so the empty state never flashes.

## Onboarding, intro banners, checklists
- NN/g mobile tutorial research: users who read tutorials had about 91% task success, skippers about 94%, with no meaningful speed difference. Contextual help beats up-front tutorials. https://www.nngroup.com/articles/mobile-tutorials/ (figures via search summary, not fully read)
- Reveal help progressively: make its existence visible, detail only on request. https://www.nngroup.com/articles/mobile-app-onboarding/ (via search summary)
- Competitors use a setup sequence: ServiceM8 (account, staff, quote/invoice templates, import clients and price list, clear test data, go-live checklist) https://www.servicem8.com/getting-started; Tradify (company details, key features, land on dashboard, create first job) https://help.tradifyhq.com/hc/en-us/articles/360039529493-Set-Up-Your-Tradify-Account; Jobber (basic setup, then optional advanced: payments, QuickBooks ~15 min) https://help.getjobber.com/en/articles/first-steps-basic-account-set-up/. Fergus has a "60 Min Setup" (content not read) https://intercom.help/fergus/en/.
- Dismissible intro banners: weakly sourced (vendor/blog material), but the consensus is one dismissible banner or hint per page, remembered once dismissed. Appcues is vendor marketing. https://appcues.com/blog/user-onboarding
- Pitfalls: modal tours at launch ("push revelation"), banners that return after dismissal, checklists that block use of the app.
- Recommendation: a "Get started" checklist card on the home page, 3 to 5 steps, with a progress count, each step linking straight to the screen. It is skippable, collapsible and auto-hides when done. Dismissible page banners store a flag per user in localStorage or the DB, with a "Show help again" link in settings.

## Glossary / plain language
- No page fetched on trade-app glossaries. Judgement only: put terms in the UI wording first, with a "Help" page as a backstop. Unverified.
- Recommendation: a single Help page with "Words we use" (job, sign-off, variation, etc.), reachable from the "?" tips via "More in Help".

## Recommendations for SignOff
1. Build one `<HelpTip>` toggletip (button + `role="status"` live region, Escape/outside-tap closes), not hover tooltips.
2. Keep tap targets at least 44px, with a visible "?" or "Help" label. Never put essential instructions only in a tip.
3. Use one `<Field>` wrapper: visible label above, one-sentence hint under, error under that, ids wired to `aria-describedby`.
4. Mark optional fields "(optional)"; skip asterisks. Say "All fields are required unless marked optional" at the top of long forms.
5. No placeholder-as-label. Use placeholders only for formatting examples, if at all.
6. Every empty list gets an explanation of what it is, a primary action button, and a loading skeleton so empty states don't flash.
7. Home page "Get started" checklist (add shop details, add a customer, create a job, send for sign-off), linked steps, progress count, collapsible, auto-hides when complete.
8. Page intro banners are short (1-2 sentences), dismissible, remembered per user, and restorable from Settings or Help.
9. No launch tours or modal walkthroughs. Teach in context, at the point of the task.
10. Plain-language labels throughout, with a Help page glossary ("Words we use") linked from tips.
11. Make Help reachable from every screen (header "?" link), and test with a real tradesperson on a phone.
