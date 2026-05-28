import { z } from "zod";
import { browserService } from "../../services/browser.service.js";

export const takeScreenshotSchema = z.object({
  fullPage: z.boolean().optional().default(false),
});

export async function takeScreenshot(input: z.infer<typeof takeScreenshotSchema>) {
  const { fullPage } = input;
  const page = await browserService.getPage();
  const buffer = await page.screenshot({ fullPage, type: "png" });
  return {
    data: buffer.toString("base64"),
    mimeType: "image/png",
  };
}
