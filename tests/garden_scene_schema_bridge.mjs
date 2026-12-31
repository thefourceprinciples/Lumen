import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const snapshot = JSON.parse(process.argv[2] || '{}');
const source = readFileSync(new URL('../garden_scene.js', import.meta.url), 'utf8');
const sandbox = { window: {}, URL, Date, console };
vm.runInNewContext(source, sandbox);
const scene = sandbox.window.LumenGardenScene.toLkiScene(snapshot);
process.stdout.write(JSON.stringify(scene));
