export const REPO = 'https://github.com/tahmidxp96/aula-s75-pro-web-driver';
const VERSION = __APP_VERSION__, COMMIT = __APP_COMMIT__, BUILT = __APP_BUILT__;
const commitUrl = COMMIT ? `${REPO}/commit/${COMMIT}` : REPO;
const built = new Date(BUILT);

/** Small version tag under the brand; links to the commit this page was built from. */
export const VersionTag = () => (
  <a class="ver-tag" href={commitUrl} target="_blank" rel="noopener noreferrer"
    title={`Version ${VERSION}${COMMIT ? `, commit ${COMMIT}` : ''}, built ${built.toLocaleString()}`}>
    v{VERSION}
  </a>
);

/** Advanced tab: which build is running, with links for bug reports. */
export function BuildInfo() {
  return (
    <section class="card build">
      <h2>About this build</h2>
      <dl>
        <dt>version</dt><dd>{VERSION}</dd>
        <dt>commit</dt><dd>{COMMIT ? <a href={commitUrl} target="_blank" rel="noopener noreferrer">{COMMIT}</a> : 'local build'}</dd>
        <dt>built</dt><dd>{built.toLocaleString()}</dd>
        <dt>source</dt><dd><a href={REPO} target="_blank" rel="noopener noreferrer">github.com/tahmidxp96/aula-s75-pro-web-driver</a></dd>
        <dt>licenses</dt><dd><a href={`${REPO}/blob/main/LICENSING.md`} target="_blank" rel="noopener noreferrer">MIT or 0BSD</a>, <a href="./third-party-licenses.txt" target="_blank" rel="noopener">third-party notices</a></dd>
        <dt>report a bug</dt><dd><a href={`${REPO}/issues/new`} target="_blank" rel="noopener noreferrer">open an issue</a> and include the version above</dd>
      </dl>
    </section>
  );
}
