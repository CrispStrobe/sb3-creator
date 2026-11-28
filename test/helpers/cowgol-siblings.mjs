import {requireSiblings, requireSiblingProfile} from './siblings.mjs';

export const COWGOL_BOARD_REVISION = 'd21d6d8b819263eb08231134b7556efa82289a90';

/** Keep normal CI's engine profile separate from the dedicated native oracle. */
export function cowgolMachineSiblings(required = false) {
    const configured = required || Object.hasOwn(process.env, 'COWGOL_BW_BOARD');
    const gate = configured ? requireSiblingProfile({
        name: 'bw-board', env: 'COWGOL_BW_BOARD',
        revision: COWGOL_BOARD_REVISION, workflow: '.github/workflows/cowgol.yml'
    }) : requireSiblings('bw-board');
    return {...gate, configured};
}
