import { z } from "zod";
const id = z.int().min(0).max(99);
const list = z.array(z.int().min(0).max(3)).max(10);
const day = z.object({
  done: list.refine((a) => a.length === new Set(a).size),
  text: z.record(z.string().regex(/^[01]-(?:[0-9]|1[0-3])$/), z.string()),
  checks: z.record(z.string().regex(/^[01]-\d{2,3}$/), z.boolean()),
  fit: z.int().min(0).max(6).optional(),
  amount: z.number().optional(),
  training: z
    .record(z.string().regex(/^[0-6]$/), z.int().positive())
    .optional(),
  topic: z.array(z.int().min(0).max(13)).length(2).optional(),
  count: z.int().nonnegative().optional(),
});
const date = z.union([z.literal(""), z.iso.date()]);
export const schema = z.object({
  days: z.record(z.iso.date(), day),
  target: z.string(),
  exam: date,
  deadline: date,
  history: z.record(
    z.string().regex(/^(?:0|[1-9]\d?)$/),
    z.array(z.union([z.literal(0), z.literal(1)])),
  ),
  session: z
    .object({
      ids: z.array(id).min(1).max(10),
      answers: list,
      mode: z.string(),
      end: z.int().nonnegative(),
      finished: z.boolean(),
      show: z.boolean(),
    })
    .refine(
      (s) =>
        s.answers.length <= s.ids.length &&
        (s.finished ||
          (s.show ? s.answers.length > 0 : s.answers.length < s.ids.length)),
    )
    .optional(),
});
export function download(data: unknown, date: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(schema.parse(data))], {
      type: "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "police-note-" + date + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
