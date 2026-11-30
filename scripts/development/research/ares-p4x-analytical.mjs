import { readFileSync } from 'node:fs';
import { riCompare,riFreeze } from '../../../src/core/road-impact-model.js';
export const X34_COVER=riFreeze(JSON.parse(readFileSync(new URL('../../../tests/fixtures/ares-p4-evidence/p4x-x34-exact-cover-46079959187.json',import.meta.url),'utf8')));
export const X34_IDS=Object.freeze(X34_COVER.rows.filter(r=>r.min<=4).map(r=>r.id));
export {analyticalTrials} from './ares-p4-operation-analytical.mjs';
