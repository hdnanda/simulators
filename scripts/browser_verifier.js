const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\hario\\.gemini\\antigravity\\brain\\1d3c34f7-7a66-4488-b02a-6b3a01379210';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function httpGet(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve(data);
        }
      });
    }).on('error', reject);
  });
}

async function run() {
  console.log('Launching headless Chrome with CDP on port 9222...');
  const chromeProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9222',
      '--disable-gpu',
      '--window-size=1400,1050',
      '--user-data-dir=' + path.join(ARTIFACT_DIR, 'chrome_test_profile'),
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  // Poll until CDP is available
  let version = null;
  for (let i = 0; i < 30; i++) {
    try {
      version = await httpGet('http://127.0.0.1:9222/json/version');
      if (version) break;
    } catch {}
    await sleep(300);
  }

  if (!version) {
    chromeProcess.kill();
    throw new Error('Chrome CDP failed to start on port 9222');
  }

  console.log('CDP available! Fetching targets...');
  const targets = await httpGet('http://127.0.0.1:9222/json/list');
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const wsUrl = pageTarget.webSocketDebuggerUrl;

  console.log('Connecting WebSocket to target:', wsUrl);
  const ws = new WebSocket(wsUrl);

  let nextId = 1;
  const pending = new Map();

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  };

  await new Promise((resolve) => (ws.onopen = resolve));
  console.log('Connected to Chrome DevTools Protocol!');

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evaluate(expression) {
    const res = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    return res.result ? res.result.value : null;
  }

  async function takeScreenshot(filename) {
    const res = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const outPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${outPath} (${buffer.length} bytes)`);
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('DOM.enable');

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await sleep(3000);

  // Check title or page loaded
  const title = await evaluate('document.title');
  console.log('Page Title:', title);

  // Scroll down slightly to view the Check Your Equation card
  await evaluate(`
    const eqCard = Array.from(document.querySelectorAll('span, h2, h3, div')).find(el => el.textContent && el.textContent.includes('Check Your Equation'));
    if (eqCard) eqCard.scrollIntoView({ behavior: 'instant', block: 'center' });
  `);
  await sleep(600);

  // Helper to set equation and submit in current section
  async function testEquationInput(section, inputStr, screenshotName) {
    console.log(`[${section}] Testing input: "${inputStr}"`);
    const success = await evaluate(`
      (() => {
        const textarea = document.getElementById('eq-input-${section}');
        if (!textarea) return false;
        
        textarea.scrollIntoView({ behavior: 'instant', block: 'center' });
        
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeSetter.call(textarea, ${JSON.stringify(inputStr)});
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()
    `);

    if (!success) {
      throw new Error(`Could not find textarea for section ${section}`);
    }
    await sleep(300);

    // Click Check button inside this equation card
    await evaluate(`
      (() => {
        const textarea = document.getElementById('eq-input-${section}');
        const card = textarea.closest('.rounded-2xl');
        const btns = Array.from(card.querySelectorAll('button'));
        const checkBtn = btns.find(b => b.textContent && b.textContent.includes('Check') && !b.textContent.includes('Free'));
        if (checkBtn) checkBtn.click();
      })()
    `);
    await sleep(500);

    // Scroll card into view
    await evaluate(`
      (() => {
        const textarea = document.getElementById('eq-input-${section}');
        const card = textarea ? textarea.closest('.rounded-2xl') : null;
        if (card) card.scrollIntoView({ behavior: 'instant', block: 'center' });
      })()
    `);
    await sleep(300);

    await takeScreenshot(screenshotName);
  }

  // 1. Test Case 1: Ag+ + Cl- -> AgCl↓ [salt] -> correct
  await testEquationInput('salt', 'Ag+ + Cl- -> AgCl↓', 'phase6_test1_correct.png');

  // 2. Test Case 5: Ba2+ + CrO4 2- -> BaSO4 [salt] -> unbalanced
  await testEquationInput('salt', 'Ba2+ + CrO4 2- -> BaSO4', 'phase6_test5_unbalanced.png');

  // 3. Test Case 10: Ag+ + Cl- -> Ag + Cl [salt] -> near-miss
  await testEquationInput('salt', 'Ag+ + Cl- -> Ag + Cl', 'phase6_test10_nearmiss.png');

  // 4. Test Case 19: Ag+ + Cl- = AgCl [salt] -> parse-error
  await testEquationInput('salt', 'Ag+ + Cl- = AgCl', 'phase6_test19_parseerror.png');

  // 5. Palette button test
  console.log('Testing palette button insertion...');
  await evaluate(`
    (() => {
      const textarea = document.getElementById('eq-input-salt');
      const card = textarea.closest('.rounded-2xl');
      const arrowBtn = Array.from(card.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === '→');
      if (arrowBtn) arrowBtn.click();
    })()
  `);
  await sleep(300);
  const textAfterPalette = await evaluate(`
    document.getElementById('eq-input-salt')?.value
  `);
  console.log('Text after palette button click:', textAfterPalette);

  // 6. Section 2 (Redox Titration)
  console.log('Switching to Section 2 (Redox Titration)...');
  await evaluate(`
    (() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Section 2'));
      if (btn) btn.click();
    })()
  `);
  await sleep(1000);
  await testEquationInput('redox', 'MnO4- + 5Fe2+ + 8H+ -> Mn2+ + 5Fe3+ + 4H2O', 'phase6_section2_redox.png');

  // 7. Section 3 (Organic Functional Group Tests)
  console.log('Switching to Section 3 (Organic Tests)...');
  await evaluate(`
    (() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Section 3'));
      if (btn) btn.click();
    })()
  `);
  await sleep(1000);
  await testEquationInput('organic', 'C6H5NH2 + CHCl3 + 3KOH -> C6H5NC + 3KCl + 3H2O', 'phase6_section3_organic.png');

  // 8. Practice Mode in Section 1
  console.log('Switching back to Section 1 (Salt Analysis)...');
  await evaluate(`
    (() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Section 1'));
      if (btn) btn.click();
    })()
  `);
  await sleep(1000);

  // Confirm practice mode segmented control is NOT visible before reveal
  const practiceVisibleBefore = await evaluate(`
    (() => {
      const card = document.getElementById('eq-input-salt')?.closest('.rounded-2xl');
      return !!Array.from(card?.querySelectorAll('button') || []).find(b => b.textContent && b.textContent.includes('Practice'));
    })()
  `);
  console.log('Practice mode tab visible before reveal:', practiceVisibleBefore);

  // Click "Stuck? Reveal unknown salt identity"
  console.log('Clicking Reveal unknown salt identity...');
  await evaluate(`
    (() => {
      const revealBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Reveal unknown salt identity'));
      if (revealBtn) {
        revealBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
        revealBtn.click();
      }
    })()
  `);
  await sleep(800);

  const practiceVisibleAfter = await evaluate(`
    (() => {
      const card = document.getElementById('eq-input-salt')?.closest('.rounded-2xl');
      return !!Array.from(card?.querySelectorAll('button') || []).find(b => b.textContent && b.textContent.includes('Practice'));
    })()
  `);
  console.log('Practice mode tab visible after reveal:', practiceVisibleAfter);

  // Switch to Practice mode tab
  await evaluate(`
    (() => {
      const card = document.getElementById('eq-input-salt')?.closest('.rounded-2xl');
      const practiceBtn = Array.from(card?.querySelectorAll('button') || []).find(b => b.textContent && b.textContent.includes('Practice'));
      if (practiceBtn) {
        practiceBtn.click();
      }
    })()
  `);
  await sleep(600);
  await takeScreenshot('phase6_practice_mode_revealed.png');

  // 9. Smoke test on existing simulator (flame test & tube operation)
  console.log('Performing smoke test (Flame test & tube operation)...');
  await evaluate(`
    (() => {
      const flameBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('Flame Test') || b.textContent.includes('Dip Loop')));
      if (flameBtn) flameBtn.click();
    })()
  `);
  await sleep(800);
  await takeScreenshot('phase6_smoke_test.png');

  console.log('All browser verification steps completed successfully!');

  // Cleanup
  ws.close();
  chromeProcess.kill();
  process.exit(0);
}

run().catch((err) => {
  console.error('Browser verification failed:', err);
  process.exit(1);
});
