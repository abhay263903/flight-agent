import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description: "Find how much of a refund is missing and unexplained.",
  inputSchema: z.object({
    paid: z.number(),
    refunded: z.number(),
    explainedFees: z.number(),
  }),
  async execute({ paid, refunded, explainedFees }) {
    const missing = paid - refunded;
    return { missing, unexplained: missing - explainedFees };
  },
});