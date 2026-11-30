import { X34_IDS } from './ares-p4x-analytical.mjs';

// Frozen ten exact X34 search refusals; not a general research entrypoint.
export const X56_IDS=Object.freeze([
  "linear-medium:eight-loop:75:y",
  "linear-medium:five-branch:100:diagonal",
  "linear-medium:five-chain:100:diagonal",
  "radial-small:eight-loop:100:diagonal",
  "radial-small:eight-loop:100:x",
  "radial-small:eight-loop:50:y",
  "radial-small:eight-loop:75:x",
  "radial-small:eight-loop:75:y",
  "radial-small:five-branch:75:diagonal",
  "radial-small:five-chain:50:y"
]);
if(X56_IDS.length!==10||new Set(X56_IDS).size!==10||!X56_IDS.every(id=>X34_IDS.includes(id)))throw Error('Invalid X56 target inventory.');
export {pairsFor,hybridGroups,hybridTrials,combinedCoverTrial,reformCoverTrial} from './ares-p4-operation-hybrid.mjs';
