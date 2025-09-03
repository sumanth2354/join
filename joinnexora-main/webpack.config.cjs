const path = require('path');
const webpack = require('webpack');

module.exports = {
  entry: './handler-neon-db.js',
  target: 'node',
  mode: 'production',
  optimization: {
    minimize: false
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [['@babel/preset-env', { targets: { node: '18' } }]]
          }
        }
      }
    ]
  },
  resolve: {
    extensions: ['.js']
  },
  output: {
    filename: 'handler-bundled.js',
    path: path.resolve(__dirname, './'),
    libraryTarget: 'commonjs2'
  },
  externals: {
    'aws-sdk': 'aws-sdk'
  },
  plugins: [
    new webpack.DefinePlugin({
      'process.env.NODE_ENV': JSON.stringify('production')
    })
  ],
  node: {
    __dirname: false,
    __filename: false
  }
}; 