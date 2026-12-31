import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LHCI = path.join(ROOT, 'node_modules', '@lhci', 'cli', 'src', 'cli.js');
const tempDir = path.join(ROOT, '.lighthouseci');
const configs = [
  ['mobile', 'lighthouserc.mobile.cjs'],
  ['desktop', 'lighthouserc.desktop.cjs']
];

rmSync(tempDir, { recursive: true, force: true });

for (const [name, config] of configs) {
  const reportDir = path.join(ROOT, 'reports', 'lighthouse', name);
  rmSync(reportDir, { recursive: true, force: true });
  mkdirSync(reportDir, { recursive: true });
  console.log('\n=== Lighthouse ' + name + ' ===');
  const result = spawnSync(process.execPath, [LHCI, 'autorun', '--config=' + config], {
    cwd: ROOT,
    stdio: 'inherit'
  });
  if (result.status !== 0) {
    console.error('Lighthouse ' + name + ' 未通过，停止后续检查。');
    process.exit(result.status || 1);
  }
}

const summary = path.join(ROOT, 'reports', 'lighthouse');
if (!existsSync(summary)) {
  console.error('未找到 Lighthouse 报告目录：' + summary);
  process.exit(1);
}
rmSync(tempDir, { recursive: true, force: true });
console.log('\nLighthouse 移动端与桌面端检查均已通过，报告位于 ' + summary);
