// Inactive native E profile. Never imported by preview-app or the public factory.
// No caller-selectable flag, persisted switch, source rewriting or rectangle path.
import {nwCreateEditorHost} from './preview-host.js';
export function nwCreateInactiveTwoKHost(options={}){return nwCreateEditorHost(options);}
export const NW_INACTIVE_TWO_K_PROFILE='royal-breakthrough-e-inactive';
