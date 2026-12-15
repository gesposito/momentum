// One Jest run over both packages; the projects' own configuration sits next to each package.
export default {
  projects: ["<rootDir>/packages/luxon", "<rootDir>/packages/migrate"],
  coverageDirectory: "coverage",
  // Jest 30 matches these against the repository root (Jest 29 matched them per project); files
  // that no test imports are not listed, since each project's roots are its tests
  collectCoverageFrom: [
    "packages/{luxon,migrate}/src/**/*.ts",
    "!packages/luxon/src/zone.ts",
    "!packages/luxon/src/polyfill.ts",
  ],
};
