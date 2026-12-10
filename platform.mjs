// Mở link, trình duyệt và thư mục trên Windows, macOS, Linux.
import { spawn } from 'node:child_process';
import path from 'node:path';

function run(exe, args) {
  const p = spawn(exe, args, { detached: true, stdio: 'ignore' });
  p.on('error', (e) => console.error(`Không mở được ${exe}: ${e.message}`));
  p.unref();
}
const opener = { win32: 'explorer.exe', darwin: 'open' }[process.platform] || 'xdg-open';

export const openUri = (uri) => run(opener, [uri]);

// browser (không bắt buộc, trong config.local.json): { "exe": "…/chrome.exe", "args": ["--profile-directory=Default"] }
export function openBrowser(url, browser) {
  if (browser?.exe) run(browser.exe, [...(browser.args || []), url]);
  else openUri(url);
}

// mở trình quản lý file, chọn sẵn file nếu hệ điều hành cho phép
export function revealFile(file) {
  if (process.platform === 'win32') run('explorer.exe', [`/select,${file}`]);
  else if (process.platform === 'darwin') run('open', ['-R', file]);
  else run('xdg-open', [path.dirname(file)]);
}
