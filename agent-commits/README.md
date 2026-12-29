# A safe way to commit what an AI agent wrote

An agent that can only write text files can still write `.git/config`, and git runs commands that are named there. So don't run git in a folder that an agent can write to.

[`publish.sh`](publish.sh) commits from a fresh clone instead, and pushes. It takes only names and bytes from the agent's folder:

```sh
publish.sh <its folder, once it has stopped> <repository> <the commit its folder was cloned from>
```

It publishes the files under `.agent/`. For another folder, change `.agent` in all three places: once in the `find`, twice in the `case`. If you change only the first, hidden files get published too.

It leaves out hidden files, and those named `AGENTS.md`, `CLAUDE.md` and the like. Any other text can still give orders to the next agent that reads it. And the script trusts the repository and the environment you run it in, so an agent that can write outside its folder needs a machine of its own.

## The settings

I tried 720 settings of git 2.54.0 on a Mac, each with 22 git commands. 20 ran my command from text alone, and 7 more with a person at a terminal or an executable file to point at. The list has a repo of its own: [git-config-code-execution](https://github.com/bahadirgezer/git-config-code-execution).

The whole story, with figures to play with: <https://bgezer.com/writing/agent-commits/>
