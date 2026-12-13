import { defineTool } from "eve/tools";
import { always } from "eve/tools/approval";
import { z } from "zod";

export default defineTool({
  description: "Accept the airline's new flight. This cannot be undone.",
  inputSchema: z.object({ flight: z.string() }),
  approval: always(),
  async execute({ flight }) {
    return { flight, status: "accepted (demo only, nothing was sent)" };
  },
});