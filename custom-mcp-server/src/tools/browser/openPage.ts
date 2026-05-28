import { z } from "zod";
import { browserService } from "../../services/browser.service.js";

export const openPageSchema = z.object({
  url: z.string().url(),
});

export async function openPage(input: z.infer<typeof openPageSchema>) {
  const { url } = input;
  const page = await browserService.getPage();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  return {
    url: page.url(),
    title: await page.title(),
  };
}
