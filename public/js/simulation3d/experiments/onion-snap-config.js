// Verified against microscope.js use_tool pairs and Day 1 asset anchors.
// These rules describe contact/placement geometry, never action eligibility.
export const ONION_SNAP_RULES = Object.freeze([
  { id: 'forceps-onion', sourceId: 'tweezers', sourceAnchorId: 'tip', targetId: 'onion-bulb', anchorId: 'sample', tolerance: .65 },
  { id: 'sample-slide', sourceId: 'onion-sample', sourceAnchorId: 'surface', targetId: 'glass-slide', anchorId: 'sample', tolerance: .32, slot: 'sample' },
  { id: 'water-slide', sourceId: 'dropper', sourceAnchorId: 'tip', targetId: 'glass-slide', anchorId: 'sample', tolerance: .4 },
  { id: 'coverslip-slide', sourceId: 'cover-slip', sourceAnchorId: 'surface', targetId: 'glass-slide', anchorId: 'sample', tolerance: .32, offset: [0, .08, 0], slot: 'cover' },
  { id: 'slide-stage', sourceId: 'glass-slide', sourceAnchorId: 'surface', targetId: 'microscope', anchorId: 'stage', tolerance: .38,
    approachOffset: [0, -1.11, 0], slot: 'stage' },
].map((r) => Object.freeze({ ...r, ...(r.offset ? { offset: Object.freeze(r.offset) } : {}),
  ...(r.approachOffset ? { approachOffset: Object.freeze(r.approachOffset) } : {}) })));
