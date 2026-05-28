import { z } from "zod";
import { browserService } from "../../services/browser.service.js";

export const fillInputSchema = z.object({
  selector: z.string(),
  value: z.string(),
  submit: z.boolean().optional().default(false),
});

export async function fillInput(input: z.infer<typeof fillInputSchema>) {
  const { selector, value, submit } = input;
  const page = await browserService.getPage();
  await page.locator(selector).fill(value);
  if (submit) {
    await page.keyboard.press("Enter");
    await page.waitForLoadState("domcontentloaded");
  }
  return {
    url: page.url(),
    title: await page.title(),
  };
}
