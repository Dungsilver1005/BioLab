"""Pure Python mirror of the approved JS registry and reducer contract v1."""
from copy import deepcopy

from . import SimulationError
from . import microscope, photosynthesis, germination
from .specimen import SpecimenModule
from . import water_transport
from . import digestion, ventilation
from . import mitosis, dna

REGISTRY = {}


def register_experiment(experiment_id, version, module):
    if (not isinstance(experiment_id, str) or not experiment_id or type(version) is not int or version < 1
            or any(not callable(getattr(module, key, None)) for key in ('initial', 'validate', 'reduce'))
            or (experiment_id, version) in REGISTRY):
        raise SimulationError('UNSUPPORTED_EXPERIMENT')
    REGISTRY[experiment_id, version] = module


def lookup(experiment_id, version):
    if not isinstance(experiment_id, str) or type(version) is not int or (experiment_id, version) not in REGISTRY:
        raise SimulationError('UNSUPPORTED_EXPERIMENT')
    return REGISTRY[experiment_id, version]


def initial_state(experiment_id, version=1):
    return {'experiment_id': experiment_id, 'version': version, 'status': 'active',
            'data': deepcopy(lookup(experiment_id, version).initial())}


def reduce(state, action):
    module = lookup(state.get('experiment_id'), state.get('version'))
    module.validate(action)
    copy = deepcopy(state)
    if state['status'] == 'completed':
        return {'accepted': False, 'feedback_code': 'ALREADY_COMPLETED', 'state': copy}
    return deepcopy(module.reduce(copy, deepcopy(action)))


register_experiment('onion-epidermis', 1, microscope)
register_experiment('photosynthesis-light', 1, photosynthesis)
register_experiment('seed-germination', 1, germination)
register_experiment('protist-observation', 1, SpecimenModule(['euglena', 'paramecium']))
register_experiment('cell-comparison', 1, SpecimenModule(['leaf', 'animal']))
register_experiment('stem-water-transport', 1, water_transport)
register_experiment('starch-digestion', 1, digestion)
register_experiment('lung-ventilation', 1, ventilation)
register_experiment('mitosis-model', 1, mitosis)
register_experiment('dna-complement', 1, dna)
