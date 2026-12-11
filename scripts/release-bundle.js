/**
 * React Native CLI entry used by the Android release bundle task.
 * Native release builds run from a short SUBST drive so Windows can compile
 * C++. Node's default realpath keeps that drive letter, while Metro resolves
 * imports to the real OneDrive path and then cannot hash them. Run the CLI
 * with every path translated through the OS realpath.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function toReal(input) {
  if (typeof input !== 'string' || !/^[A-Za-z]:[\\/]/.test(input)) return input;
  const missing = [];
  let current = path.normalize(input);
  while (current.length > 3 && !fs.existsSync(current)) {
    missing.push(path.basename(current));
    current = path.dirname(current);
  }
  let real = current;
  try {
    real = fs.realpathSync.native(current);
  } catch {
    return input;
  }
  return missing.length ? path.join(real, ...missing.reverse()) : real;
}

const root = toReal(process.cwd());
const cli = path.join(root, 'node_modules', 'react-native', 'cli.js');
if (!fs.existsSync(cli)) {
  console.error(`React Native CLI not found at ${cli}`);
  process.exit(1);
}

const args = process.argv.slice(2).map(toReal);
console.error(`release-bundle root=${root}`);
const result = spawnSync(process.execPath, [cli, ...args], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
  windowsHide: true,
});

process.exit(result.status == null ? 1 : result.status);
