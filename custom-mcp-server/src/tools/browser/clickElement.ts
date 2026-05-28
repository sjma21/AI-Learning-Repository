import { z } from "zod";
import { browserService } from "../../services/browser.service.js";

export const clickElementSchema = z.object({
  selector: z.string(),
});

export async function clickElement(input: z.infer<typeof clickElementSchema>) {
  const { selector } = input;
  const page = await browserService.getPage();
  await page.locator(selector).click();
  return {
    url: page.url(),
    title: await page.title(),
  };
}
