const URL = 'http://127.0.0.1:4179/';
// GitHub 的 Ubuntu runner 不允许 Chrome 使用默认沙箱，仅 Linux 上关闭沙箱。
const chromeFlags = process.platform === 'linux' ? '--no-sandbox --disable-dev-shm-usage' : undefined;

module.exports = {
  ci: {
    collect: {
      url: [URL],
      startServerCommand: '"' + process.execPath + '" tools/serve_lighthouse.mjs',
      startServerReadyPattern: 'http://localhost:4179',
      startServerReadyTimeout: 30000,
      numberOfRuns: 1,
      settings: {
        formFactor: 'mobile',
        screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 3, disabled: false },
        throttlingMethod: 'simulate',
        ...(chromeFlags ? { chromeFlags } : {})
      }
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.75 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
        'largest-contentful-paint': ['warn', { maxNumericValue: 4000 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        'total-blocking-time': ['warn', { maxNumericValue: 600 }],
        'total-byte-weight': ['error', { maxNumericValue: 1048576 }],
        'errors-in-console': ['error', { maxLength: 0 }],
        'resource-summary:third-party:count': ['error', { maxNumericValue: 0 }]
      }
    },
    upload: {
      target: 'filesystem',
      outputDir: './reports/lighthouse/mobile',
      reportFilenamePattern: 'report.%%EXTENSION%%'
    }
  }
};
