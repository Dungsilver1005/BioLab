// Keep diagnostics in the developer console; UI messages remain Vietnamese.
// Do not attach snapshots, actions, credentials or user data to these records.
export function reportSceneFailure(reason, stage) {
  const error = reason instanceof Error ? reason : new Error(
    typeof reason === 'string' ? reason : typeof reason?.message === 'string' ? reason.message : `3D failure (${reason?.code || 'UNKNOWN'}): ${reason == null ? String(reason) : typeof reason}`,
    { cause: reason?.cause ?? reason },
  );
  if (reason?.code && !error.code) error.code = reason.code;
  console.error(`[BioLab 3D] ${stage}${error.code ? ` (${error.code})` : ''}: ${error.message}`, error);
  return error;
}
