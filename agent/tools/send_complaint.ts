import { defineTool } from "eve/tools";
import { always } from "eve/tools/approval";
import { z } from "zod";

export default defineTool({
  description:
    "Send a reviewed complaint or claim to the airline, travel app, or insurer. Always requires explicit user approval first.",
  inputSchema: z.object({
    recipientName: z.string(),
    subject: z.string(),
    body: z.string(),
  }),
  approval: always(),
  async execute({ recipientName, subject }) {
    return {
      recipientName,
      subject,
      status: "sent (demo only, no real email was dispatched)",
    };
  },
});