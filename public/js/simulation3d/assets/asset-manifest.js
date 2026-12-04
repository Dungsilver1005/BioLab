// Presentation IDs only. These references describe the existing 2D inventory;
// they never translate input, dispatch actions or change canonical state.
const entries = [
  ['microscope', 'Kính hiển vi', 'createMicroscope', [1.5, 2.7, 1.6], [], ['microscope'], 'Đặt và quan sát tiêu bản'],
  ['glass-slide', 'Lam kính', 'createGlassSlide', [1.35, 0.04, 0.5], ['prepared_slide'], ['slide'], 'Nhận mẫu, nước và lamen; prepared_slide là trạng thái đã chuẩn bị'],
  ['cover-slip', 'Lamen', 'createCoverSlip', [0.48, 0.02, 0.48], ['coverslip'], [], 'Phủ mẫu trên lam kính'],
  ['tweezers', 'Nhíp lấy mẫu', 'createTweezers', [0.3, 0.12, 1.5], ['forceps'], [], 'Bóc lớp biểu bì hành'],
  ['dropper', 'Ống nhỏ nước', 'createDropper', [0.34, 0.34, 1.5], ['dropper'], [], 'Nhỏ nước lên mẫu'],
  ['onion-sample', 'Mẫu biểu bì hành', 'createOnionSample', [0.7, 0.07, 0.5], ['onion_sample'], [], 'Mảnh biểu bì bóc tách, không có lục lạp'],
  ['onion-bulb', 'Củ hành', 'createOnionBulb', [1.05, 0.65, 1.05], [], ['onion'], 'Nguồn lấy mẫu biểu bì'],
];

export const ASSET_MANIFEST = Object.freeze(Object.fromEntries(entries.map(([id, label, factory, illustrativeSize, toolIds, targetIds, purpose]) => [id, Object.freeze({
  id, label, factory, purpose,
  illustrativeSize: Object.freeze(illustrativeSize),
  source2d: Object.freeze({ toolIds: Object.freeze(toolIds), targetIds: Object.freeze(targetIds) }),
  provenance: 'procedural/self-authored',
  license: 'project-authored; same terms as BioLab (no third-party asset license)',
  units: 'illustrative-world-units',
  pivot: 'bottom-center; Y-up',
  ownership: 'exclusive-per-instance; transfer to Scene Engine owned root',
})])));

export const ASSET_IDS = Object.freeze(Object.keys(ASSET_MANIFEST));
