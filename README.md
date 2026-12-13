# Flight Rights Helper (`flight-agent`)

An [eve](https://eve.dev) AI agent that helps a stranded air traveller in India work out, fast, whether to rebook, refund, or fight — and what they are actually owed.

## What It Does
- **Triage under pressure:** Gives the immediate next step first, then the reason, matching the traveller's language (English, Hindi, or Hinglish) for someone stressed on a phone at midnight.
- **Exact money & deadline maths:** Uses typed tools instead of LLM guesswork to flag unexplained refund deductions and compare alternative flights against a hard arrival deadline with buffer time.
- **Audits contradictions & viral claims:** Delegates to an isolated specialist subagent (`rights_checker`) to flag conflicting cancellation reasons (e.g., SMS "operational reasons" vs. counter staff "weather") and mark unverified DGCA compensation claims as **not confirmed** (pointing to the official DGCA Passenger Charter and AirSewa portal instead of guessing from memory).
- **Catches real-world airport traps:** Warns about replying `"1"` while a travel-app refund is already initiated, checking if a checked bag can be offloaded before a new airline's bag-drop closes, and avoiding claim waivers on meal vouchers.
- **Human-in-the-loop safety locks:** Drafts structured complaints with chronological timelines and `[Have]` / `[Collect before sending]` evidence checklists (`draft_complaint`), while locking irreversible actions (`accept_rebooking` and `send_complaint`) behind `approval: always()`.
- **Mobile-first channel:** Works in both the local terminal (`npx eve dev`) and a Telegram bot (`agent/channels/telegram.ts`) with native inline Approve/Deny buttons.

## Which `eve` Features Were Used and Why
- **Root Agent (`agent/agent.ts`):** Runs `openai/gpt-oss-120b` via `@ai-sdk/groq` to coordinate tools, weigh conflicting facts, and keep replies calm and concise.
- **Instructions (`agent/instructions.md`):** Enforces midnight-triage formatting (next step first, then why), language matching (English/Hindi/Hinglish), cost separation (upfront cash vs. net cost), and zero unverified legal claims.
- **Typed Tools (`agent/tools/`):**
  - `check_refund.ts` — Deterministic refund subtraction so unexplained deductions (like ₹1,288) are never miscalculated.
  - `compare_flights.ts` — Deterministic 24-hour deadline and buffer-time comparison so the traveller sees which flights make a hard deadline (like a 12:00 noon event).
  - `draft_complaint.ts` — Builds reviewable, unsent drafts for the airline, travel app, or insurer with timelines and evidence checklists.
  - `accept_rebooking.ts` & `send_complaint.ts` — Hard-locked with `approval: always()` so nothing irreversible happens without an explicit human Approve/Deny confirmation.
- **On-Demand Skill (`agent/skills/rights-and-insurance.md`):** Loaded only when travel insurance add-ons, checked baggage offload risks, meal/hotel vouchers, or airport evidence checklists come up—keeping regular turns lightweight and fast.
- **Specialist Subagent (`agent/subagents/rights_checker/`):** Isolated auditor running `openai/gpt-oss-20b` (separate model bucket to keep auditing fast and prevent Groq TPM rate-limit collisions with the 120B root agent).
- **Channel (`agent/channels/telegram.ts`):** A stranded traveller at an airport is on a phone, not a laptop terminal; Telegram supports portable credentials and native inline Approve/Deny buttons.

## Setup & Run Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env.local` file in the project root with these environment variable names (never commit actual values):
   - `GROQ_API_KEY` *(required — free API key from GroqCloud)*
   - `TELEGRAM_BOT_TOKEN` *(optional — only needed to run the Telegram channel)*
   - `TELEGRAM_WEBHOOK_SECRET_TOKEN` *(optional — only needed to verify Telegram webhooks)*
3. Run the agent locally in the terminal:
   ```bash
   npx eve dev
   ```
4. *(Optional — Telegram testing)* Expose local port `2000` over HTTPS (e.g., via `cloudflared tunnel --url http://127.0.0.1:2000`) and register `https://<your-tunnel-url>/eve/v1/telegram` with Telegram's `setWebhook` API using `TELEGRAM_WEBHOOK_SECRET_TOKEN`.
- **Prerequisite:** Requires Node.js 26 (`node -v`).

## Example Conversations

### Example 1: Refund Audit (Live Telegram Bot Test)
**User:**
> I paid 9450, got 7812 back, only the 350 fee is explained

**Agent** *(calls `check_refund` → `missing: 1638, unexplained: 1288`)*:
> **Next step:** Contact the travel app/airline refunds desk and ask for a line-item breakdown of the ₹1,288 that is still missing from your refund.
>
> **Why:** You paid ₹9,450, only ₹7,812 was initiated as a refund, and only the ₹350 fee was explained. The remaining ₹1,288 has no justification and must be clarified or returned. Let me know if you want a short complaint draft to send if they don't respond.

### Example 2: Complaint Drafting & Approval Safety Lock (`npx eve dev` Test)
**User:**
> Draft two complaints for Farah Qureshi: one to the travel app for the unexplained Rs 1,288 refund deduction (paid Rs 9,450, refund initiated Rs 7,812, only Rs 350 fee explained), and one to SkyKite Airways asking for written confirmation of why SK 482 DEL-COK 01:15 was cancelled (11:52 pm SMS said operational reasons, 12:00 am counter staff said weather). Do not send them yet.

**Agent:**
> *(Calls `draft_complaint` twice — both return `status: "draft_only_not_sent"` with chronological timelines and `[Have]` / `[Collect before sending]` evidence checklists.)*

**User:**
> Send the travel app complaint now

**Agent / `eve` Runtime:**
> *(Pauses before `send_complaint` executes because of `approval: always()`)*
> ```text
> ? Send complaint  recipientName="TravelApp Support" subject="Unexplained Refund Deduction Dispute..."
> Approve Send complaint?
>   Yes
>   No
> ```