import { chromium, Browser, Page } from "playwright";

class BrowserService {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async getPage(): Promise<Page> {
    if (!this.browser) {
      this.browser = await chromium.launch({ headless: true });
    }
    if (!this.page || this.page.isClosed()) {
      this.page = await this.browser.newPage();
    }
    return this.page;
  }

  async close() {
    await this.browser?.close();
    this.browser = null;
    this.page = null;
  }
}

export const browserService = new BrowserService();
