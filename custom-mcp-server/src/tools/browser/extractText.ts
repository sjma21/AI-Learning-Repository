import { z } from "zod";
import { browserService } from "../../services/browser.service.js";

export const extractTextSchema = z.object({
  selector: z.string().optional().default("body"),
});

export async function extractText(input: z.infer<typeof extractTextSchema>) {
  const { selector } = input;
  const page = await browserService.getPage();
  const text = await page.locator(selector).innerText();
  return { text };
}
