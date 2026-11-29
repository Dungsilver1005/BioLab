"""Pure simulation validation helpers, shared by versioned reducers."""


class SimulationError(ValueError):
    def __init__(self, code='INVALID_ACTION'):
        self.code = code
        super().__init__(code)


def exact(value, keys):
    return isinstance(value, dict) and set(value) == set(keys)


def action_shape(action, schemas):
    if not exact(action, ('type', 'params')) or not isinstance(action['type'], str) or action['type'] not in schemas:
        raise SimulationError()
    schema = schemas[action['type']]
    if not exact(action['params'], schema):
        raise SimulationError()
    if any(not validate(action['params'][key]) for key, validate in schema.items()):
        raise SimulationError()


def int_enum(values):
    return lambda value: type(value) is int and value in values


def result(state, accepted=True, code='OK'):
    return {'accepted': accepted, 'feedback_code': code, 'state': state}
