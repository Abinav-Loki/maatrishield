import puppeteer from 'puppeteer';

(async () => {
    let browser;
    try {
        console.log('Launching browser...');
        browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
        const page = await browser.newPage();

        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.error(`BROWSER ERROR:`, msg.text());
            } else {
                console.log(`LOG:`, msg.text());
            }
        });

        page.on('pageerror', err => {
            console.error('UNCAUGHT PAGE ERROR:', err.toString());
        });

        console.log('Navigating to auth...');
        await page.goto('http://localhost:5173/auth/patient', { waitUntil: 'networkidle0' });

        console.log('Clicking login...');
        const loginBtn = await page.$('button[type="submit"]');
        if (loginBtn) {
            await loginBtn.click();
            await page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => { });
        } else {
            console.log('No login button found.');
        }

        console.log('Current URL:', page.url());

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
            console.log('Demo button not found!');
            // Dump the body HTML so we can see what rendered
            const bodyHtml = await page.evaluate(() => document.body.innerHTML);
            console.log(bodyHtml.substring(0, 500) + '...');
        }

        console.log('Done.');
    } catch (e) {
        console.error('SCRIPT ERROR:', e.message);
    } finally {
        if (browser) await browser.close();
    }
})();
