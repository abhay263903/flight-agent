import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Build a structured, ready-to-review complaint or claim draft for the airline, travel_app, or insurer with a chronological timeline and evidence checklist. Does NOT send anything.",
  inputSchema: z.object({
    recipientType: z.enum(["airline", "travel_app", "insurer"]),
    recipientName: z.string().describe("Name of the airline, travel app, or insurer"),
    passengerName: z.string(),
    flightDetails: z.string().describe("Flight number, route, and scheduled time"),
    amountClaimedInr: z.number().optional(),
    summaryOfIssue: z.string(),
    timeline: z
      .array(
        z.object({
          time: z.string().describe("Timestamp, e.g. 11:52 pm"),
          source: z.string().describe("e.g. Airline SMS, Travel app email, Counter staff"),
          event: z.string(),
        }),
      )
      .describe("Chronological list of what happened and when"),
    evidenceHave: z.array(z.string()).describe("Evidence already on the traveller's phone"),
    evidenceNeeded: z.array(z.string()).describe("Evidence still to collect before sending"),
  }),
  async execute(input) {
    const subjectMap = {
      airline: `Formal Complaint & Written Cancellation Confirmation — ${input.flightDetails}`,
      travel_app: `Unexplained Refund Deduction Dispute — ${input.flightDetails}`,
      insurer: `Trip Cancellation / Delay Claim Notice — ${input.flightDetails}`,
    };

    const headerLines = [
      `To: ${input.recipientName} Support / Grievance Team`,
      `Passenger: ${input.passengerName}`,
      `Flight: ${input.flightDetails}`,
      ...(input.amountClaimedInr !== undefined
        ? [`Amount under review / claimed: Rs ${input.amountClaimedInr}`]
        : []),
    ];

    const timelineLines = input.timeline
      .map((item) => `- ${item.time} (${item.source}): ${item.event}`)
      .join("\n");

    const evidenceLines = [
      ...input.evidenceHave.map((e) => `- [Have] ${e}`),
      ...input.evidenceNeeded.map((e) => `- [Collect before sending] ${e}`),
    ].join("\n");

    const draft = [
      ...headerLines,
      "",
      "Summary of Issue:",
      input.summaryOfIssue,
      "",
      "Chronological Timeline:",
      timelineLines,
      "",
      "Evidence Checklist:",
      evidenceLines,
      "",
      "Requested Action:",
      "Please reply in writing with an itemized breakdown or official confirmation and a timeline for resolution.",
    ].join("\n");

    return {
      status: "draft_only_not_sent",
      recipientType: input.recipientType,
      subject: subjectMap[input.recipientType],
      draft,
    };
  },
});