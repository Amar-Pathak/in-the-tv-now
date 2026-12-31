import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const KEYS = process.env.DOG_KEYS ?? path.join(os.homedir(), 'In the TV now keys');
export const RELEASE = path.join(ROOT, 'windows/app/release.json');
export const java = (name) => (process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', name) : name);
