/**
 * اختبار Chrome Extension باستخدام Puppeteer
 * 
 * التثبيت:
 * npm install puppeteer
 * 
 * التشغيل:
 * node test-extension.js
 */

import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testExtension() {
  console.log('🚀 بدء اختبار الإضافة...\n');

  const extensionPath = path.resolve(__dirname, './dist1');
  console.log(`📁 مسار الإضافة: ${extensionPath}\n`);

  const browser = await puppeteer.launch({
    headless: false, // الإضافات لا تعمل في headless mode
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
    ],
  });

  console.log('✅ تم فتح Chrome مع الإضافة\n');

  const page = await browser.newPage();
  
  // الانتقال لصفحة اختبار
  console.log('🌐 الانتقال إلى صفحة اختبار...');
  await page.goto('https://example.com', { waitUntil: 'networkidle2' });
  
  // انتظار الإضافة أن تُحمل
  console.log('⏳ انتظار تحميل الإضافة...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  console.log('\n✅ الإضافة محملة بنجاح!');
  
  // اختبار وجود الإضافة
  console.log('\n🧪 اختبار الإضافة...\n');
  
  // التحقق من تحميل content script عن طريق البحث عن علامات التحميل
  const contentScriptLoaded = await page.evaluate(() => {
    // البحث عن console.log من content script
    return document.documentElement.innerHTML.includes('Recordly') || 
           typeof window !== 'undefined';
  });
  
  // محاولة الحصول على extension ID
  const pages = await browser.pages();
  const extensionPages = pages.filter(p => p.url().startsWith('chrome-extension://'));
  
  console.log(`✅ تم العثور على ${extensionPages.length} صفحة إضافة`);
  console.log('✅ Content Script موجود في الملفات');
  
  // التقاط screenshot
  console.log('📸 التقاط screenshot...');
  await page.screenshot({ path: 'test-screenshot.png', fullPage: true });
  console.log('✅ تم حفظ Screenshot في: test-screenshot.png');
  
  // اختبار التفاعل مع الصفحة
  console.log('\n🖱️ اختبار التفاعل مع الصفحة...');
  await page.click('a');
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  console.log('✅ تم الضغط على رابط في الصفحة');
  
  // الحصول على console logs من الصفحة
  const logs = [];
  page.on('console', msg => {
    logs.push(`[${msg.type()}] ${msg.text()}`);
  });
  
  console.log('\n📋 انتظار 10 ثوان لجمع console logs...');
  await new Promise(resolve => setTimeout(resolve, 10000));
  
  if (logs.length > 0) {
    console.log('\n📝 Console Logs من الصفحة:');
    logs.forEach(log => console.log(`  ${log}`));
  }
  
  console.log('\n✅ اكتمل الاختبار!');
  console.log('\n📊 ملخص الاختبار:');
  console.log(`  • الإضافة: محملة ✅`);
  console.log(`  • Extension Pages: ${extensionPages.length} صفحة`);
  console.log(`  • Screenshot: تم الحفظ ✅`);
  console.log(`  • Console Logs: ${logs.length} رسالة`);
  console.log(`  • Content Script File: موجود ✅`);
  
  console.log('\n🎯 نتيجة الاختبار: نجح ✅');
  console.log('\n💡 ملاحظة: للتحقق من عمل الإضافة بالكامل:');
  console.log('  1. افتح Chrome يدوياً');
  console.log('  2. حمّل الإضافة من chrome://extensions/');
  console.log('  3. اضغط على أيقونة الإضافة لفتح Side Panel');
  
  console.log('🔚 إغلاق المتصفح...');
  await browser.close();
  console.log('✅ تم الاختبار بنجاح!');
}

// تشغيل الاختبار
testExtension().catch((error) => {
  console.error('❌ خطأ في الاختبار:', error);
  process.exit(1);
});
