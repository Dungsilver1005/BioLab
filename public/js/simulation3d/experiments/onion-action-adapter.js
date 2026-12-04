import { ONION_SNAP_RULES } from './onion-snap-config.js';

const pairs = [['forceps', 'onion'], ['onion_sample', 'slide'], ['dropper', 'slide'], ['coverslip', 'slide'], ['prepared_slide', 'microscope']];
export const ONION_ACTION_MAPPING = Object.freeze(ONION_SNAP_RULES.map((rule, i) => Object.freeze({
  ...rule, tool: pairs[i][0], target: pairs[i][1],
})));
const exact = (v, keys) => v !== null && typeof v === 'object' && !Array.isArray(v)
  && Object.keys(v).length === keys.length && keys.every((key) => Object.hasOwn(v, key));
const vector = (v, size) => Array.isArray(v) && v.length === size && v.every(Number.isFinite);
function transform(v) {
  return exact(v, ['position', 'quaternion', 'scale']) && vector(v.position, 3) && vector(v.quaternion, 4) && vector(v.scale, 3)
    && v.scale.every((x) => x > 0) && Math.abs(Math.hypot(...v.quaternion) - 1) < 1e-7;
}
// Output is always constructed from this allowlist, never a client action ID,
// client score/state, pointer position or an inferred preparation step.
export function mapOnionIntent(intent) {
  if (intent?.version !== 1) return null;
  if (intent.type === 'snap') {
    if (!exact(intent, ['version', 'type', 'token', 'ownerId', 'sourceId', 'targetId', 'sourceAnchorId', 'anchorId', 'ruleId', 'transform'])
        || intent.ownerId !== 'onion-epidermis' || !Number.isSafeInteger(intent.token) || intent.token < 1 || !transform(intent.transform)) return null;
    const r = ONION_ACTION_MAPPING.find((r) => r.id === intent.ruleId && r.sourceId === intent.sourceId && r.targetId === intent.targetId
      && r.sourceAnchorId === intent.sourceAnchorId && r.anchorId === intent.anchorId);
    return r ? { type: 'use_tool', params: { tool: r.tool, target: r.target } } : null;
  }
  if (intent.type !== 'control') return null;
  if (intent.control === 'observe' && exact(intent, ['version', 'type', 'control'])) return { type: 'observe', params: {} };
  if (!exact(intent, ['version', 'type', 'control', 'value'])) return null;
  if (intent.control === 'objective' && [4, 10, 40].includes(intent.value)) return { type: 'set_objective', params: { x: intent.value } };
  if (intent.control === 'focus' && ['coarse', 'fine'].includes(intent.value)) return { type: 'focus', params: { mode: intent.value } };
  return null;
}
