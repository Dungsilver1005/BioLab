from copy import deepcopy
import json
from pathlib import Path

import pytest

from backend.simulation import SimulationError
from backend.simulation.engine import initial_state, reduce, lookup

from backend.routes.catalog import CANONICAL
SUPPORTED = tuple(CANONICAL)
FIXTURES = Path(__file__).resolve().parents[1] / 'fixtures' / 'simulation'
CASES = [case for slug in SUPPORTED for case in json.loads((FIXTURES / (slug + '.json')).read_text(encoding='utf-8'))]


@pytest.mark.parametrize('case', CASES, ids=lambda case: case['name'])
def test_shared_fixtures_determinism_and_nonmutation(case):
    state = initial_state(case['experiment_id'], case['version'])
    for entry in case['actions']:
        before, action_before = deepcopy(state), deepcopy(entry['action'])
        for _ in range(2):
            if 'expected_error' in entry:
                with pytest.raises(SimulationError) as error:
                    reduce(state, entry['action'])
                assert error.value.code == entry['expected_error']
            else:
                assert reduce(state, entry['action']) == entry['expected']
            assert state == before and entry['action'] == action_before
        if 'expected' in entry:
            state = deepcopy(entry['expected']['state'])


@pytest.mark.parametrize('slug,version', [('unknown', 1), ('onion-epidermis', True), ('onion-epidermis', 2), ({}, 1)])
def test_unsupported_experiment_version_is_explicit(slug, version):
    with pytest.raises(SimulationError) as error:
        initial_state(slug, version)
    assert error.value.code == 'UNSUPPORTED_EXPERIMENT'


def test_integer_booleans_independent_snapshots_and_completed_validation():
    state = initial_state('onion-epidermis')
    with pytest.raises(SimulationError):
        reduce(state, {'type': 'set_objective', 'params': {'x': True}})
    state['status'] = 'completed'
    with pytest.raises(SimulationError):
        reduce(state, {'type': 'observe', 'params': {'extra': 1}})
    result = reduce(state, {'type': 'observe', 'params': {}})
    assert result['feedback_code'] == 'ALREADY_COMPLETED'
    result['state']['data']['step'] = 5
    assert state['data']['step'] == 0
    for slug in SUPPORTED:
        assert lookup(slug, 1) is not None


def test_registry_covers_every_shared_fixture_and_canonical_id():
    from backend.simulation.engine import REGISTRY
    from backend.routes.catalog import CANONICAL
    assert set(SUPPORTED) == set(CANONICAL) == {path.stem for path in FIXTURES.glob('*.json')}
    assert set(REGISTRY) == {(slug, 1) for slug in SUPPORTED}
    assert len([case for case in CASES if case['experiment_id'] in (
        'onion-epidermis', 'photosynthesis-light', 'seed-germination')]) == 12
