import { createExperimentScene } from './protist-scene.js';
import { definePractice, contactPair, placeAt } from './practice-definition.js';
import { mountSpecimen } from '../../views/specimen-view.js';
import { specimenModule } from '../../simulation/specimen.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

export function createDefinition() {
  const samples = ['euglena', 'paramecium'];
  return definePractice({ id: 'protist-observation', createScene: createExperimentScene,
    mountControls: (container, context) => mountSpecimen(container, context, samples), validate: specimenModule(samples).validate,
    pairs: [
      ...samples.map((s) => contactPair(`${s}-sample`, 'slide', `${s}_sample`, 'slide', { anchorId: 'sample', tolerance: .65 })),
      // Horizontal bench drag can approach the mounted slide from below; the
      // confirmed sample change brings the slide back to preparation in reducer.
      ...samples.map((s) => contactPair(`${s}-sample`, 'slide', `${s}_sample`, 'slide', { anchorId: 'sample', approachOffset: [0, -.85, 0], tolerance: .45 })),
      contactPair('water', 'slide', 'water', 'slide', { sourceAnchorId: 'tip', anchorId: 'sample', tolerance: .65 }),
      contactPair('coverslip', 'slide', 'coverslip', 'slide', { anchorId: 'sample', offset: [0, .08, 0] }),
      contactPair('slide', 'microscope', 'prepared_slide', 'microscope', { anchorId: 'stage', approachOffset: [0, -1.11, 0], tolerance: .65 }),
    ],
    project(content, data, layout) {
      if (data.mounted) placeAt(content, layout, 'slide', 'microscope', 'stage');
      if (data.sample) placeAt(content, layout, `${data.sample}-sample`, 'slide', 'sample', [0, .02, 0], .16);
      if (data.covered) placeAt(content, layout, 'coverslip', 'slide', 'sample', [0, .08, 0]);
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
