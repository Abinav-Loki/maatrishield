import puppeteer from 'puppeteer';

(async () => {
    let browser;
    try {
        console.log('Launching browser...');
        browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
        const page = await browser.newPage();

        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.error(`BROWSER ERROR [${msg.type()}]:`, msg.text());
            } else {
                console.log(`LOG:`, msg.text());
            }
        });

        page.on('pageerror', err => {
            console.error('UNCAUGHT PAGE ERROR:', err.toString());
        });

        console.log('Navigating to auth/doctor...');
        await page.goto('http://localhost:5173/auth/doctor', { waitUntil: 'networkidle0' });

        console.log('Typing credentials...');
        await page.type('input[type="email"]', 'sarah@clinic.com');
        await page.type('input[type="password"]', 'password123'); // Assuming default or anything if there's no real backend validation

        console.log('Clicking login...');
        await Promise.all([
            page.waitForNavigation({ waitUntil: 'networkidle0' }),
            page.click('button[type="submit"]')
        ]).catch(e => console.log('Navigation wait error:', e.message));

        console.log('Current URL:', page.url());
        if (page.url().includes('dashboard')) {
            console.log('Successfully reached dashboard.');
        } else {
            // Dump html if failing to login
            const bodyHtml = await page.evaluate(() => document.body.innerHTML);
            console.log(bodyHtml.substring(0, 300) + '...');
            return;
        }

        console.log('Looking for Start Demo button...');
        const buttons = await page.$$('button');
        let demoBtn = null;
        for (const btn of buttons) {
            const text = await page.evaluate(el => el.textContent, btn);
            if (text && text.includes('Start Demo')) {
                demoBtn = btn;
                break;
            }
        }

        if (demoBtn) {
            console.log('Clicking Start Demo...');
            await demoBtn.click();
            await new Promise(r => setTimeout(r, 4000));
        } else {
            console.log('Demo button not found on dashboard!');
        }

        console.log('Done.');
    } catch (e) {
        console.error('SCRIPT ERROR:', e.message);
    } finally {
        if (browser) await browser.close();
    }
})();
