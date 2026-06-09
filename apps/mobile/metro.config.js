const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

config.watchFolders = [workspaceRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]
// Leave hierarchical lookup ENABLED (Metro default) so the resolver can walk
// up the dir tree from a file inside .pnpm/.../node_modules/<pkg>/ to find
// sibling transitive deps in the same .pnpm/.../node_modules/ folder. With
// disableHierarchicalLookup=true, expo-router's import of @expo/metro-runtime
// (which then imports whatwg-fetch, anser, etc.) fails because Metro doesn't
// traverse into pnpm's virtual store.
config.resolver.unstable_enablePackageExports = true

// Force a SINGLE React instance into the bundle.
// posthog-react-native (and potentially other libs) do NOT declare a `react`
// peer dependency, so under pnpm's isolated store Metro's hierarchical lookup
// resolves their `import 'react'` up to the WEB app's react@19.2.3 instead of
// this app's react@19.1.0 (pinned by Expo SDK 54 / RN 0.81). Two React copies in
// the Hermes Release bundle leave the hooks dispatcher null for the "wrong" copy
// and crash at runtime inside such a component:
//   TypeError: Cannot read property 'useMemo' (or 'useRef') of null
// CI `expo export` does not catch this (both copies bundle fine) — it is
// runtime-only, so it surfaces only in the standalone build. Pin every
// `react` / `react/*` import to this app's single copy.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react' || moduleName.startsWith('react/')) {
    return {
      type: 'sourceFile',
      filePath: require.resolve(moduleName, { paths: [projectRoot] }),
    }
  }
  return context.resolveRequest(context, moduleName, platform)
}

module.exports = config
