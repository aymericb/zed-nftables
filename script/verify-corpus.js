#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// Verify that every code fragment in test/corpus/*.txt is accepted by the
// real nft(8) parser (`nft --check`), so the grammar's corpus stays in sync
// with actual nftables syntax. Fragments marked with the ":error" corpus
// attribute are checked the other way around: nft must reject them.
//
// A handful of fragments are known to always fail here and are not
// fixable by editing the fragment, because `nft --check` does more than
// syntax checking -- it round-trips through the kernel, and these hit
// limits of that round trip rather than of the grammar:
//
//   - commands.txt "rename_command": nft can't rename an object within
//     the same batch it was created in (the handle isn't assigned until
//     commit, and --check never commits). Verifying it would require
//     applying the setup for real in a separate step before checking the
//     rename, which this script doesn't do.
//   - commands.txt "delete/destroy by handle, get element": same root
//     cause -- deleting by a table/rule handle or reading back a set
//     element requires objects that were only ever created in the same
//     uncommitted --check batch.
//   - objects.txt "quota, limit, and secmark declarations" and
//     commands.txt "standalone add bodies ...": `secmark` requires SELinux
//     to resolve the security context, and SELinux is unavailable in this
//     environment (no /sys/fs/selinux). The latter also hits the `tunnel`
//     object limitation below.
//   - objects.txt "synproxy and tunnel declarations, including a nested
//     vxlan sub-block": the `tunnel` object fails even as real root
//     outside any namespace with a minimal body, suggesting a
//     kernel/nftables version mismatch for this object type here.
//   - chains.txt "netdev chain: device list, flags offload, and a
//     variable policy": `flags offload` fails because dummy interfaces
//     (the only kind this script can create) don't support hardware/flow
//     offload.

import { $, fs, path, os, chalk } from 'zx';

$.verbose = false;

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const corpusDir = path.join(repoRoot, 'test', 'corpus');

function splitCorpus(text, fileName) {
  const lines = text.split('\n');
  const sepRe = /^={3,}$/;
  const dashRe = /^-{3,}$/;
  const tests = [];

  let i = 0;
  const n = lines.length;
  while (i < n) {
    if (!sepRe.test(lines[i])) {
      i++;
      continue;
    }
    i++; // header open
    const nameLines = [];
    while (i < n && !sepRe.test(lines[i])) {
      nameLines.push(lines[i]);
      i++;
    }
    // Attribute lines (":error", ":skip", ...) follow the test name inside
    // the header block.
    const attributes = nameLines.filter((l) => /^:\w/.test(l.trim())).map((l) => l.trim());
    const name = nameLines.filter((l) => !/^:\w/.test(l.trim())).join('\n').trim();
    i++; // header close

    const bodyStart = i;
    let dashIdx = -1;
    let j = i;
    while (j < n && !sepRe.test(lines[j])) {
      if (dashRe.test(lines[j])) dashIdx = j;
      j++;
    }
    if (dashIdx === -1) {
      i = j;
      continue;
    }
    const body = lines.slice(bodyStart, dashIdx).join('\n').replace(/^\n+|\n+$/g, '');
    tests.push({ file: fileName, name, attributes, body });
    i = j;
  }
  return tests;
}

const corpusFiles = (await fs.readdir(corpusDir))
  .filter((f) => f.endsWith('.txt'))
  .sort();

const fragments = [];
for (const file of corpusFiles) {
  const text = await fs.readFile(path.join(corpusDir, file), 'utf8');
  fragments.push(...splitCorpus(text, file));
}

const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'verify-corpus-'));
try {
  // Stub target for fragments that `include` a file by relative path (nft
  // resolves relative includes against the including file's directory).
  await fs.writeFile(path.join(workDir, 'foo.nft'), '');

  const failures = [];

  for (const frag of fragments) {
    const fragPath = path.join(workDir, 'fragment.nft');
    await fs.writeFile(fragPath, frag.body + '\n');

    // A handful of fragments reference network interfaces by name (oif/iif
    // matches, netdev chain devices, ...). Create them as dummy links in the
    // fragment's own fresh netns so such references resolve.
    const setup = 'ip link add eth0 type dummy; ip link add eth1 type dummy;';
    const result = await $`unshare --user --net --map-root-user -- sh -c ${
      `${setup} exec timeout 5 nft --check -f ${fragPath}`
    }`
      .nothrow()
      .quiet();
    if (frag.attributes.includes(':error')) {
      // The corpus marks this fragment as a syntax error; nft must reject it.
      if (result.exitCode === 0) {
        failures.push({ ...frag, output: '(expected nft --check to fail, but it succeeded)' });
      }
    } else if (result.exitCode !== 0) {
      failures.push({ ...frag, output: result.stderr || result.stdout });
    }
  }

  console.log(`checked ${fragments.length} fragment(s) from ${corpusDir} with: nft --check`);

  if (failures.length === 0) {
    console.log(chalk.green('all fragments parsed successfully'));
    process.exit(0);
  }

  console.log();
  console.log(chalk.red(`${failures.length} fragment(s) failed:`));
  for (const f of failures) {
    console.log();
    console.log('----------------------------------------');
    console.log(`${f.file}: ${f.name}`);
    console.log(f.output.trim());
  }

  process.exit(1);
} finally {
  await fs.rm(workDir, { recursive: true, force: true });
}
