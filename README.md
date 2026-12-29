# Code from my articles

Small, tested pieces of code from the articles on [bgezer.com](https://bgezer.com/writing/). Each folder answers one question and needs no packages: copy what you want.

| Question | Folder |
|---|---|
| How do I commit what an AI agent wrote? Which git settings run a command [has its own repo](https://github.com/bahadirgezer/git-config-code-execution) | [agent-commits](agent-commits/) |
| How do I test that an app doesn't just go silent? | [agents-hide](agents-hide/) |
| Which way is down, when a turning plane fools the iPhone's gravity? | [turning-plane](turning-plane/) |
| How do I fix a phone's compass with a picture of the sun? | [sun-compass](sun-compass/) |
| How do I find a phone's heading from the roads in a photo? | [roads-below](roads-below/) |
| How does a phone know that it is flying, without a network? | [flying-or-on-the-ground](flying-or-on-the-ground/) |
| How high can the ground be here? Europe and the US in 3.6 MB | [continent](continent/) |
| Are these two ads the same flat? | [same-flat](same-flat/) |

Most of it comes from [Ubi](https://ubi.versamigo.com/), my iPhone app that names what you see from a plane window. The TypeScript runs as it is in Node 22.18 or later, and is short enough to rewrite in Swift or Kotlin.

```sh
node --test
```

The code is under the [MIT licence](LICENSE). That licence is not for the height file, `continent/highest-ground.avh`: its sources have [their own terms](continent/CREDITS.md).

Bahadir Gezer, [bgezer.com](https://bgezer.com/)
