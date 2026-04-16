const path = require('path');

module.exports = {
  mode: 'production',
  entry: './src/index.js',
  output: {
    filename: 'popup-menu.js',
    path: path.resolve(__dirname, 'dist'),
  },
};
