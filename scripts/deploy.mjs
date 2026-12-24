import { execFileSync } from 'node:child_process'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

if (git('branch', '--show-current') !== 'main' || git('status', '--porcelain')) {
  throw new Error('Review and commit your changes on main before publishing.')
}

// Publish the exact tracked dist tree. Ignored files and project history stay out.
const source = git('rev-parse', 'HEAD')
const tree = git('rev-parse', source + ':dist')
const files = git('ls-tree', '-r', tree).split('\n')
if (!files.every(line => /^100644 blob [0-9a-f]+\t((index|update)\.html|\.nojekyll|manifest\.webmanifest|(icon-192|icon-512|icon-maskable|apple-touch-icon)\.png|[\w-]+\.(css|js))$/.test(line))
    || !files.some(line => line.endsWith('\t.nojekyll'))) {
  throw new Error('Review dist for unexpected files, links or a missing .nojekyll marker.')
}

git('fetch', '--no-tags', 'origin', 'refs/heads/gh-pages:refs/remotes/origin/gh-pages')
const previous = git('rev-parse', 'refs/remotes/origin/gh-pages')
if (git('rev-parse', previous + '^{tree}') === tree) {
  console.log('The gh-pages branch already matches dist.')
} else {
  const release = git('-c', 'user.name=ParcelPilot Contributors', '-c', 'user.email=contributors@parcelpilot.invalid',
    'commit-tree', tree, '-p', previous, '-m', 'Publish ParcelPilot from ' + source.slice(0, 12))
  git('push', '--no-follow-tags', 'origin', release + ':refs/heads/gh-pages')
  console.log('Pushed the static app to gh-pages. Check the Pages deployment on GitHub.')
}
