import puppeteer from 'puppeteer';

(async () => {
    try {
        const browser = await puppeteer.launch({ headless: true });
        const page = await browser.newPage();
        page.on('console', msg => console.log('BROWSER LOG [', msg.type(), ']:', msg.text()));
        page.on('pageerror', err => console.log('BROWSER ERROR:', err.toString()));
        await page.goto('http://localhost:5174/auth/patient');
        await new Promise(r => setTimeout(r, 2000));
        await browser.close();
    } catch (e) {
        console.error('SCRIPT ERROR:', e.message);
    }
})();
