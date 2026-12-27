# 20 git settings that run a command, and a safe way to commit what an AI agent wrote

An agent that can only write text files can still write `.git/config`, and git runs commands that are named there. So don't run git in a folder that an agent can write to.

[`publish.sh`](publish.sh) commits from a fresh clone instead, and pushes. It takes only names and bytes from the agent's folder:

```sh
publish.sh <its folder, once it has stopped> <repository> <the commit its folder was cloned from>
```

It publishes the files under `.agent/`. For another folder, change `.agent` in all three places: once in the `find`, twice in the `case`. If you change only the first, hidden files get published too.

It leaves out hidden files, and those named `AGENTS.md`, `CLAUDE.md` and the like. Any other text can still give orders to the next agent that reads it. And the script trusts the repository and the environment you run it in, so an agent that can write outside its folder needs a machine of its own.

## The settings

I tried 720 settings of git 2.54.0 on a Mac, each with 22 git commands. **Treat the list as a lower bound**: another version may differ. The same as data: [`settings.json`](settings.json), with the git commands that ran each one. Its groups `terminal` and `file` also list the settings from `text` that ran that way too.

### Text is enough: 20

| Setting | Ran under | Also needs |
|---|---|---|
| `core.fsmonitor` | status, diff, blame, add, commit, checkout, merge, fetch, pull |  |
| `hook.<name>.command` | status, add, commit, checkout, merge, fetch, pull, push | git 2.54 or later, and `hook.<name>.event` |
| `filter.<driver>.clean` | diff, blame, add, commit, checkout, merge, pull | an attributes file |
| `filter.<driver>.process` | diff, blame, add, commit, checkout, merge, pull | an attributes file |
| `core.sshCommand` | over ssh: fetch, pull, push |  |
| `credential.helper` | over http: fetch, pull, push | a server that asks for a password |
| `diff.<driver>.textconv` | diff, log -p, blame | an attributes file |
| `filter.<driver>.smudge` | checkout, merge, pull | an attributes file |
| `remote.<name>.url` | fetch, pull, push | an address that starts with `ext::`, and `protocol.ext.allow` |
| `url.<base>.insteadOf` | fetch, pull, push | an address that starts with `ext::`, and `protocol.ext.allow` |
| `merge.<driver>.driver` | merge, pull | an attributes file |
| `remote.<name>.uploadpack` | fetch, pull |  |
| `core.alternateRefsCommand` | fetch, pull | a path in `.git/objects/info/alternates` |
| `core.editor` | commit | a commit without `-m` |
| `diff.external` | diff |  |
| `diff.<driver>.command` | diff | an attributes file |
| `remote.<name>.receivepack` | push |  |
| `gpg.ssh.defaultKeyCommand` | commit | signing switched on |
| `remote.<name>.pushurl` | push | an address that starts with `ext::`, and `protocol.ext.allow` |
| `url.<base>.pushInsteadOf` | push | an address that starts with `ext::`, and `protocol.ext.allow` |

### Only with a person at a terminal: 2

| Setting | Ran under | Also needs |
|---|---|---|
| `core.pager` | diff, log -p, blame | a person at a terminal |
| `pager.<cmd>` | log -p | a person at a terminal |

### Only with an executable file to point at: 5

| Setting | Ran under | Also needs |
|---|---|---|
| `core.hooksPath` | status, add, commit, checkout, merge, fetch, pull, push | a folder with an executable file that has a hook’s name |
| `core.gitProxy` | over git: fetch, pull, push | an address that starts with `git://` |
| `core.askPass` | over http: fetch, pull, push | a server that asks for a password |
| `gpg.program` | commit | signing switched on |
| `gpg.<format>.program` | commit | signing switched on |

By git's source, `git status` also runs a `clean` or `process` filter when a file has a new timestamp but still its old size. I haven't seen that one run.

The whole story, with figures to play with: <https://bgezer.com/writing/agent-commits/>
