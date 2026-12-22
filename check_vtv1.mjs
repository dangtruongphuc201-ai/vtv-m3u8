import fs from 'fs';
import { chromium } from 'playwright';

const targetUrl = 'https://fptplay.vn/xem-truyen-hinh/vtv1-hd';
const filePath = 'vtv1.m3u8';

let lines = [];
if (fs.existsSync(filePath)) {
  lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
}
if (!lines[0]) {
  lines[0] = '#EXTM3U';
}
if (lines.length < 2) {
  lines[1] = '';
}

let foundUrl = null;
const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

try {
  const context = await browser.newContext({
    viewport: { width: 440, height: 956 },
    screen: { width: 440, height: 956 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });

  const page = await context.newPage();

  page.on('response', (res) => {
    const url = res.url();
    const status = res.status();
    if (url.includes('.m3u8')) {
      console.log(`Thấy response .m3u8 [${status}]:`, url);
    }
    if (!foundUrl && status === 200 && url.includes('.m3u8')) {
      foundUrl = url;
    }
  });

  console.log('Đang mở trang:', targetUrl);
  await page.goto(targetUrl, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });

  await page.waitForTimeout(8000);

  if (!foundUrl) {
    console.log('Chưa có .m3u8, thử click màn hình...');
    await page.mouse.click(220, 480);
    await page.waitForTimeout(7000);
  }
} catch (err) {
  console.error('Lỗi khi kiểm tra trang:', err.message);
} finally {
  await browser.close();
}

if (foundUrl) {
  console.log('Tìm thấy link .m3u8 hoạt động:', foundUrl);
  lines[1] = foundUrl;
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
} else {
  console.log('Không tìm thấy link .m3u8 hoạt động -> giữ nguyên file cũ.');
}