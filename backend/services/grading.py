def procedure_score(status, rejected_count):
    return max(0, 100 - 5 * rejected_count) if status == 'completed' else None
