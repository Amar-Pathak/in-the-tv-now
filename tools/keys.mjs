// Makes the two keys that prove an update is mine. Once only: with other keys, nobody could update any more. Run: node tools/keys.mjs
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { KEYS, RELEASE, java } from './paths.mjs';

if (fs.existsSync(KEYS) && fs.readdirSync(KEYS).length) throw new Error(`There are keys in ${KEYS} already.`);
fs.mkdirSync(KEYS, { recursive: true });
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }),
  password = randomBytes(24).toString('hex');
fs.writeFileSync(path.join(KEYS, 'updates.pem'), privateKey.export({ format: 'pem', type: 'pkcs8' }));
fs.writeFileSync(path.join(KEYS, 'android.properties'), `password=${password}\n`);
execFileSync(
  java('keytool'),
  [
    '-genkeypair',
    '-keystore',
    path.join(KEYS, 'android.p12'),
    '-storetype',
    'PKCS12',
    '-alias',
    'dog',
    '-keyalg',
    'RSA',
    '-keysize',
    '4096',
    '-validity',
    '18250',
    '-dname',
    'CN=In the TV now',
    '-storepass:env',
    'DOG_PASS',
  ],
  { env: { ...process.env, DOG_PASS: password }, stdio: 'ignore' },
);
fs.writeFileSync(
  path.join(KEYS, 'READ ME.txt'),
  'These files prove that an update of "In the TV now" is mine.\r\n\r\nKeep a copy of this whole folder somewhere safe, like a USB stick.\r\nNever share it and never put it on GitHub.\r\nWithout it, everybody would have to uninstall the app and install it again.\r\n',
);
const release = JSON.parse(fs.readFileSync(RELEASE, 'utf8'));
release.key = publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
fs.writeFileSync(RELEASE, JSON.stringify(release, null, 2) + '\n');
console.log(`The keys are in ${KEYS}. Keep a copy somewhere safe.`);
