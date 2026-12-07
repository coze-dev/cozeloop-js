const {
  groupChangedFilesByProject,
  getRushConfiguration,
} = require('./utils');
const micromatch = require('micromatch');
const path = require('path');

module.exports = {
  '**/*.{ts,tsx,js,jsx,mjs}': async files => {
    const match = micromatch.not(files, [
      '**/common/_templates/!(_*)/**/(.)?*',
    ]);
    const changedFileGroup = await groupChangedFilesByProject(match);
    const lintCmds = Object.entries(changedFileGroup).flatMap(
      ([packageName, changedFiles]) => {
        const rushConfiguration = getRushConfiguration();
        const { projectFolder, packageJson } =
          rushConfiguration.getProjectByName(packageName);
        if (!/^oxlint\b/.test(packageJson.scripts?.lint)) return [];
        const filesToCheck = changedFiles
          .map(f => path.relative(projectFolder, f))
          .join(' ');
        return [
          `cd ${projectFolder}`,
          `./node_modules/.bin/oxlint --fix -- ${filesToCheck}`,
        ].join(' && ');
      },
    );

    if (!lintCmds.length) return [];
    return [
      // We can't directly return the lintCmds array here, because lint-staged would execute each command serially
      // While concurrently will execute multiple commands in parallel
      `concurrently --kill-others-on-fail ${lintCmds
        .map(r => `"${r}"`)
        .join(' ')}`,
    ];
  },
  '**/*.json': 'prettier --write',
};
