module.exports = {
  // Babel 8 reads the targets here rather than from preset-env's options
  targets: { node: "current" },
  presets: ["@babel/preset-env", "@babel/preset-typescript"],
};
