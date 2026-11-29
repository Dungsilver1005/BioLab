// Start the Flask local server first. Playwright is supplied by the test environment.
for (const script of ['phase01', 'onion', 'photosynthesis', 'phase02']) {
  console.log(`Browser suite: ${script}`);
  await import(`./${script}.mjs`);
  if (process.exitCode) break;
}
