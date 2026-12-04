import { createExhibit, put, label } from './scene-builder.js';
import { createVentilationModel } from '../assets/biology-models.js';
export function createExperimentScene() {
  const s = createExhibit('lung-ventilation', { kind: 'structure', camera: [7, 7, 11], target: [0, 1.1, 0] });
  put(s, 'bottle-lung-model', createVentilationModel, [0, 0, 0]);
  label(s, 'Ống dẫn khí · nút kín', [0, 3.9, 0], 2.1);
  label(s, 'Hai bóng mô hình phổi', [1.95, 1.8, .2], 2);
  label(s, 'Màng cao su · kéo / đẩy', [0, .3, 1.8], 2.4);
  label(s, 'Chai cứng · không mô tả trao đổi khí', [0, .15, 2.65], 3.2);
  return s;
}
