import type { Ecosystem } from '../types'

const DEPRECATED_PACKAGES = new Set<string>([
  'left-pad',
  'event-stream',
  'flatmap-stream',
  'babel-runtime',
  'babel-preset-es2015',
  'babel-preset-es2016',
  'babel-preset-es2017',
  'babel-preset-latest',
  'babel-preset-stage-0',
  'babel-preset-stage-1',
  'babel-preset-stage-2',
  'babel-preset-stage-3',
  'node-fetch',
  'request',
  'request-promise',
  'request-promise-native',
  'coffee-script',
  'gulp-util',
  'gulp-coffee',
  'jsdom',
  'extract-text-webpack-plugin',
  'html-webpack-plugin',
  'istanbul',
  'mocha',
  'chai',
  'optimize-css-assets-webpack-plugin',
  'terser-webpack-plugin',
  'node-sass',
  'vue-template-compiler',
  'vue-cli-service',
  'ttypescript',
  'awesome-typescript-loader',
  'ts-loader',
  'url-loader',
  'file-loader',
  'style-loader',
  'css-loader',
  'sass-loader',
  'postcss-loader',
  'less-loader',
  'stylus-loader',
  'resolve-url-loader',
  'mini-css-extract-plugin',
  'copy-webpack-plugin',
  'clean-webpack-plugin',
  'html-webpack-harddisk-plugin',
  'webpack-dev-server',
  'webpack-cli',
  'webpack-merge',
  'webpack-chain',
  'webpackbar',
  'friendly-errors-webpack-plugin',
  'progress-bar-webpack-plugin',
  'webpack-bundle-analyzer',
  'duplicate-package-checker-webpack-plugin',
  'circular-dependency-plugin',
  'fork-ts-checker-webpack-plugin',
  'thread-loader',
  'cache-loader',
  'hard-source-webpack-plugin',
  'speed-measure-webpack-plugin',
  'core-js-compat',
  'core-js-pure',
  'core-js-builder',
  '@babel/polyfill',
  'babel-polyfill',
  'whatwg-fetch',
  'es6-promise',
  'es6-promise-polyfill',
  'promise-polyfill',
  'url-search-params-polyfill',
  'object.assign',
  'object.values',
  'object.entries',
  'object.getownpropertydescriptors',
  'array.prototype.includes',
  'array.prototype.find',
  'array.prototype.findindex',
  'string.prototype.includes',
  'string.prototype.startswith',
  'string.prototype.endswith',
  'string.prototype.padstart',
  'string.prototype.padend',
  'string.prototype.trimstart',
  'string.prototype.trimend',
  'string.prototype.matchall',
  'string.prototype.replaceall'
])

export interface DeprecatedDatabase {
  isDeprecated(packageName: string, ecosystem?: Ecosystem): boolean
  getDeprecatedReason(packageName: string): string | undefined
  getDeprecatedPackages(): string[]
}

export class StubDeprecatedDatabase implements DeprecatedDatabase {
  private deprecated: Set<string>
  private reasons: Map<string, string>

  constructor(additional?: string[]) {
    this.deprecated = new Set(DEPRECATED_PACKAGES)
    this.reasons = new Map()

    if (additional) {
      additional.forEach(p => this.deprecated.add(p.toLowerCase()))
    }

    this.reasons.set('left-pad', '被作者从 npm 下架，推荐使用 lodash.padStart 或原生 String.prototype.padStart')
    this.reasons.set('event-stream', '存在恶意代码注入安全事件，已废弃')
    this.reasons.set('flatmap-stream', '作为 event-stream 的恶意依赖被移除')
    this.reasons.set('request', '官方已停止维护，推荐使用 node-fetch, axios, got 等替代')
    this.reasons.set('@babel/polyfill', 'Babel 7.4.0+ 已废弃，推荐使用 core-js@3 + regenerator-runtime')
    this.reasons.set('node-sass', '官方已废弃，推荐使用 dart-sass (sass 包)')
    this.reasons.set('istanbul', '已被 nyc 取代，推荐使用 nyc 或 c8')
    this.reasons.set('extract-text-webpack-plugin', 'Webpack 4+ 已废弃，推荐使用 mini-css-extract-plugin')
    this.reasons.set('gulp-util', '已拆分为独立包，推荐直接使用各工具包')
  }

  isDeprecated(packageName: string, _ecosystem?: Ecosystem): boolean {
    return this.deprecated.has(packageName.toLowerCase())
  }

  getDeprecatedReason(packageName: string): string | undefined {
    return this.reasons.get(packageName.toLowerCase())
  }

  getDeprecatedPackages(): string[] {
    return [...this.deprecated]
  }
}

const defaultDeprecatedDB = new StubDeprecatedDatabase()

export function isDeprecated(packageName: string, ecosystem?: Ecosystem): boolean {
  return defaultDeprecatedDB.isDeprecated(packageName, ecosystem)
}

export function getDeprecatedReason(packageName: string): string | undefined {
  return defaultDeprecatedDB.getDeprecatedReason(packageName)
}
