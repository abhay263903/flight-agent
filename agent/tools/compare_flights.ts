import { defineTool } from "eve/tools";
import { z } from "zod";

function toMinutes(time24h: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24h.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (hours > 23 || mins > 59) return null;
  return hours * 60 + mins;
}

export default defineTool({
  description:
    "Compare flight options against a 24-hour HH:MM deadline, checking buffer time after landing and extra out-of-pocket cost.",
  inputSchema: z.object({
    deadlineTime: z
      .string()
      .describe("Target deadline in 24-hour HH:MM format, e.g. 12:00"),
    bufferMinutes: z
      .number()
      .optional()
      .describe("Minutes needed after landing for bags and travel (default 60)"),
    options: z.array(
      z.object({
        airline: z.string(),
        flight: z.string(),
        departs: z.string().describe("Departure time in 24-hour HH:MM"),
        arrives: z.string().describe("Arrival time in 24-hour HH:MM"),
        extraCostInr: z.number(),
        seatsLeft: z.number().optional(),
      }),
    ),
  }),
  async execute({ deadlineTime, bufferMinutes, options }) {
    const deadlineMins = toMinutes(deadlineTime);
    if (deadlineMins === null) {
      return { error: "Use 24-hour HH:MM format for deadlineTime (e.g. 12:00)." };
    }
    const buffer = bufferMinutes ?? 60;

    const evaluated = options.map((opt) => {
      const arrivalMins = toMinutes(opt.arrives);
      if (arrivalMins === null) {
        return { ...opt, verdict: "invalid_arrival_time" };
      }
      const minutesBeforeDeadline = deadlineMins - arrivalMins;
      const makesDeadline = minutesBeforeDeadline >= 0;
      const comfortableWithBuffer = minutesBeforeDeadline >= buffer;
      return {
        ...opt,
        minutesBeforeDeadline,
        makesDeadline,
        comfortableWithBuffer,
        verdict: comfortableWithBuffer
          ? "makes_deadline_with_buffer"
          : makesDeadline
            ? "tight_fit"
            : "misses_deadline",
      };
    });

    return { deadlineTime, bufferMinutes: buffer, options: evaluated };
  },
});