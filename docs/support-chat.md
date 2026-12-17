# BuiltTrue AI support setup

The four Support cards open one AI support assistant with category-specific
instructions. There is no order integration, new database, or per-category agent.
Nothing in this change deploys the site.

## Add the API key locally

In the project root, create or edit `.env.local` (beside `package.json`):

```dotenv
OPENAI_API_KEY=your_actual_openai_api_key
OPENAI_SUPPORT_MODEL=gpt-4.1-mini
NEXT_PUBLIC_SUPPORT_EMAIL=your_actual_support_email
```

`OPENAI_SUPPORT_MODEL` is optional. Never use `NEXT_PUBLIC_OPENAI_API_KEY`, put the
key into a component, or commit it. `.env.local` is ignored by Git. `.env.example`
documents variable names only; entering a key there does not configure the app and
would put a secret in a tracked file. Restart `npm run dev` after editing env vars.

The existing contact form opens the visitor's email application. Setting
`NEXT_PUBLIC_SUPPORT_EMAIL` enables its destination; a delivery backend has not
been added. Contact Built True opens that same form and pre-fills the category and full
conversation. A prepared form is not a sent message. Very long email drafts may
exceed an email client's mailto limit; the transcript remains in the form to copy.

## Approve the business information

Edit **`src/lib/support-config.ts`**. This is the one source for approved answers,
policy wording, category instructions, FAQ copy, limits, and the default model.
The initial approved answers use the product details already supplied for the site.
Review them before enabling the key. Add/edit answers as concise customer-facing
text. A null or blank policy is unknown and must result in a handoff.

Please supply:

- Shipping destinations, processing time, carriers, shipping costs, and any actual
  delivery estimates. Do not imply guarantees unless that is your policy.
- How customers receive tracking and what they should do about delays/lost packages.
- Return window, eligibility, condition requirements, custom-item exclusions,
  shipping/restocking fees, and the process for requesting a return.
- Warranty coverage, duration, exclusions, required evidence, and replacement process.
- Confirmed setup/removal, cleaning, maintenance, and storage instructions.
- Custom artwork requirements, approval process, production timing, and cancellation rules.
- Approved business contact details, hours, and response-time expectations.
- Current prices, quantity discounts, taxes, and fees, if you want chat to discuss them.

Do not paste customer records or secrets into the configuration: it is also used
by the public Support UI. The assistant has no order-status or inventory access,
cannot change orders, and cannot authorize refunds or replacements.

## How replies stay grounded

`src/app/api/support-chat/route.ts` calls OpenAI's Responses API from the server.
The model returns structured approved-answer IDs and whether personal help is
needed. The server validates the IDs and constructs the reply from approved text.
It never displays free-form model-generated policy claims. Unknown questions,
unavailable service, incomplete/refused responses, and API errors offer Contact
Built True. The contact option is always accessible even when AI answers a question.

The AI routes questions to approved text; relevance can still be imperfect, so
review real questions before launch. AI support is clearly identified in the UI.
No tools for order mutations, refunds, replacements, or external lookups are exposed.

The integration follows the official [Responses structured-output documentation](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)
and uses [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini) by default.

History is held only in React memory while the popup is open. Closing it clears
the chat; Contact Built True first copies it into the existing form. No chat database
or localStorage is used. Requests use `store: false`; this is not a claim of zero
provider retention. User text is rendered as plain text, never HTML.

Default limits: 1,000 characters per customer message, 16 total history messages,
10,000 characters per conversation, 20,000 request bytes, 6 requests per minute
per IP, 100 OpenAI calls per hour per server process, and 200 output tokens per
call. The API call times out after 20 seconds. Existing in-memory rate limiting
is reused: counters reset on restart and are not shared across server instances.
Use provider account spending limits too; distributed enforcement can be added
later if needed.

## Local verification

```powershell
npx.cmd tsc --noEmit
node --test scripts/test-support-chat.cjs
```

Endpoint tests mock OpenAI; they make no paid calls. They cover missing keys,
approved-only responses, category prompts, history, handoffs, validation, size/rate
limits, and provider failures.

For desktop/mobile browser checks, run the dev server and install optional test
tools (not application dependencies):

```powershell
npm.cmd install --prefix node_modules/.support-test --no-package-lock @playwright/test
node scripts/test-support-chat-browser.cjs
```

The browser script uses installed Microsoft Edge on Windows, otherwise Playwright's
Chromium. It mocks chat HTTP replies to exercise successful messages and errors
without an API key. Screenshots go under the ignored `node_modules/.support-test`.
The real missing-key endpoint is also verifiable locally; end-to-end OpenAI replies
require a configured key and are not simulated in the product.

To build without replacing `.next` used by a running dev server:

```powershell
$env:NEXT_BUILD_DIR='node_modules/.support-build'
npm.cmd run build -- --no-lint
Remove-Item Env:NEXT_BUILD_DIR
```

Normal builds and starts still use `.next` when `NEXT_BUILD_DIR` is unset.
