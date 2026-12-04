import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolve} from '@seasonkit/core';

const root = path.dirname(fileURLToPath(import.meta.url));
const result = resolve(path.join(root, 'seasons'));
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);