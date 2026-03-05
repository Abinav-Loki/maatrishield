```javascript
/*
- [x] Implement Clinical Improvements
  - [x] Fix "Clear all seen" in Notifications (switch to deletion)
  - [x] Implement Emergency SOS button (pulsing UI)
  - [x] Add SOS broadcasting logic (alerts for doctors/guardians)
  - [x] Add SOS notification persistence
- [x] Refine Navigation
*/
import puppeteer from 'puppeteer';

(async () => {
    let browser;
    try {
        console.log('Launching browser...');
        browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
        const page = await browser.newPage();

        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.error(`BROWSER ERROR[${ msg.type() }]: `, msg.text());
            } else {
                console.log(`BROWSER LOG[${ msg.type() }]: `, msg.text());
            }
        });

        page.on('pageerror', err => {
            console.error('UNCAUGHT PAGE ERROR:', err.toString());
        });

        console.log('Navigating to http://localhost:5173/auth/patient ...');
        await page.goto('http://localhost:5173/auth/patient', { waitUntil: 'networkidle0', timeout: 10000 });

        console.log('Waiting 3 seconds to see if React crashes...');
        await new Promise(r => setTimeout(r, 3000));

        console.log('Done.');
    } catch (e) {
        console.error('SCRIPT EXECUTION ERROR:', e.message);
    } finally {
        if (browser) await browser.close();
    }
})();
