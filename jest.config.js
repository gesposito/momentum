// One Jest run over both packages; the projects' own configuration sits next to each package.
export default {
  projects: ["<rootDir>/packages/luxon", "<rootDir>/packages/migrate"],
  coverageDirectory: "coverage",
  // matched against each project's own root, so these name both packages' sources
  collectCoverageFrom: ["src/**/*.ts", "!src/zone.ts", "!src/polyfill.ts"],
};
