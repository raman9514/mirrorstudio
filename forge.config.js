const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');
const path = require('node:path');

const iconBase = path.join(__dirname, 'assets', 'icons', 'icon');

module.exports = {
  packagerConfig: {
    asar: true,
    name: 'Mirror Studio',
    executableName: 'mirror-studio',
    appBundleId: 'com.mirrorstudio.app',
    appCategoryType: 'public.app-category.productivity',
    icon: iconBase,
    osxSign: process.env.APPLE_SIGNING_IDENTITY
      ? {
          identity: process.env.APPLE_SIGNING_IDENTITY,
          hardenedRuntime: true,
          'gatekeeper-assess': false,
          entitlements: path.join(__dirname, 'assets', 'entitlements.mac.plist'),
          'entitlements-inherit': path.join(__dirname, 'assets', 'entitlements.mac.plist'),
        }
      : undefined,
    osxNotarize:
      process.env.APPLE_ID && process.env.APPLE_ID_PASSWORD && process.env.APPLE_TEAM_ID
        ? {
            appleId: process.env.APPLE_ID,
            appleIdPassword: process.env.APPLE_ID_PASSWORD,
            teamId: process.env.APPLE_TEAM_ID,
          }
        : undefined,
    extendInfo: {
      NSScreenCaptureUsageDescription:
        'Mirror Studio needs Screen Recording permission to mirror your display or an application window onto another monitor.',
    },
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      platforms: ['win32'],
      config: {
        name: 'MirrorStudio',
        setupExe: 'MirrorStudioSetup.exe',
        description: 'Desktop screen mirroring and teleprompter software.',
      },
    },
    {
      name: '@electron-forge/maker-dmg',
      platforms: ['darwin'],
      config: {
        name: 'Mirror Studio',
        format: 'ULFO',
      },
    },
    {
      name: '@electron-forge/maker-deb',
      platforms: ['linux'],
      config: {
        options: {
          name: 'mirror-studio',
          productName: 'Mirror Studio',
          genericName: 'Teleprompter and Screen Mirror',
          description: 'Cross-platform desktop screen mirroring and teleprompter application.',
          categories: ['Utility', 'AudioVideo'],
          icon: path.join(__dirname, 'assets', 'icons', 'icon.png'),
          maintainer: 'Mirror Studio',
        },
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin', 'linux'],
    },
  ],
  plugins: [
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};
