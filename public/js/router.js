export function parseRoute(hash = '') {
  let path;
  try { path = decodeURIComponent(hash.replace(/^#/, '') || '/'); }
  catch { return { name: 'not-found' }; }
  if (path === '/') return { name: 'home' };
  if (path === '/experiments') return { name: 'experiments' };
  for (const name of ['login', 'register', 'student', 'teacher']) if (path === `/${name}`) return { name };
  const lab = /^\/lab\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/attempt\/([0-9a-f]{24}))?$/.exec(path);
  return lab ? { name: 'lab', id: lab[1], ...(lab[2] ? { attemptId: lab[2] } : {}) } : { name: 'not-found' };
}

export function attemptPath(slug, id) { return `#/lab/${encodeURIComponent(slug)}/attempt/${encodeURIComponent(id)}`; }
