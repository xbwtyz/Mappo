// Explicit inactive F entry; never selected by the playable or public factory.
import {nwCreateEditorHost} from './preview-host.js';
export function nwCreateInactiveFHost(options={}){return nwCreateEditorHost(options);}
export const NW_INACTIVE_F_PROFILE='royal-budget-f-inactive';
