# Hosted source job installation failure

Run 49254060329, job 151531132696, first attempt. The test step did not run.
The failure is the runner-provided Microsoft Ubuntu repository returning HTTP 403 during apt metadata refresh; no workflow or oracle check was bypassed.

```text
﻿2026-12-14T09:37:01.3556609Z Current runner version: '2.338.2'
2026-12-14T09:37:01.3582837Z ##[group]Runner Image Provisioner
2026-12-14T09:37:01.3584039Z Hosted Compute Agent
2026-12-14T09:37:01.3584625Z Version: 20261111.635
2026-12-14T09:37:01.3585250Z Commit: b8a594ea514ff44cadb5342986c68b1eac6e22ed
2026-12-14T09:37:01.3585989Z Build Date: 2026-11-11T01:49:01Z
2026-12-14T09:37:01.3586637Z Worker ID: {13b5fd7f-ff6d-4286-88bc-4144380c3389}
2026-12-14T09:37:01.3587350Z Region: us-east-1
2026-12-14T09:37:01.3587920Z Cloud: AWS
2026-12-14T09:37:01.3588402Z ##[endgroup]
2026-12-14T09:37:01.3590448Z ##[group]Operating System
2026-12-14T09:37:01.3591087Z Ubuntu
2026-12-14T09:37:01.3591637Z 24.04.5
2026-12-14T09:37:01.3592177Z LTS
2026-12-14T09:37:01.3592671Z ##[endgroup]
2026-12-14T09:37:01.3593201Z ##[group]Runner Image
2026-12-14T09:37:01.3594084Z Image: ubuntu-24.04
2026-12-14T09:37:01.3594674Z Version: 20261129.29.1
2026-12-14T09:37:01.3595930Z Included Software: https://github.com/actions/runner-images/blob/ubuntu24/20261129.29/images/ubuntu/Ubuntu2404-Readme.md
2026-12-14T09:37:01.3597492Z Image Release: https://github.com/actions/runner-images/releases/tag/ubuntu24%2F20261129.29
2026-12-14T09:37:01.3598410Z ##[endgroup]
2026-12-14T09:37:01.3599672Z ##[group]GITHUB_TOKEN Permissions
2026-12-14T09:37:01.3602002Z Contents: read
2026-12-14T09:37:01.3602588Z Metadata: read
2026-12-14T09:37:01.3603113Z Packages: read
2026-12-14T09:37:01.3603964Z ##[endgroup]
2026-12-14T09:37:01.3606218Z Secret source: Actions
2026-12-14T09:37:01.3607131Z Cache mode: write
2026-12-14T09:37:01.3608079Z Prepare workflow directory
2026-12-14T09:37:01.3937378Z Prepare all required actions
2026-12-14T09:37:01.4014303Z Getting action download info
2026-12-14T09:37:01.6832451Z Download action repository 'actions/checkout@11d5960a326750d5838078e36cf38b85af677262' (SHA:11d5960a326750d5838078e36cf38b85af677262)
2026-12-14T09:37:03.1948777Z Download action repository 'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020' (SHA:49933ea5288caeca8642d1e84afbd3f7d6820020)
2026-12-14T09:37:03.3712735Z Download action repository 'actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02' (SHA:ea165f8d65b6e75b540449e92b4886f43607fa02)
2026-12-14T09:37:03.6946529Z Complete job name: test
2026-12-14T09:37:03.7879717Z ##[group]Run actions/checkout@11d5960a326750d5838078e36cf38b85af677262
2026-12-14T09:37:03.7881040Z with:
2026-12-14T09:37:03.7881967Z   repository: CrispStrobe/bw-board
2026-12-14T09:37:03.7888994Z   token: ***
2026-12-14T09:37:03.7889712Z   ssh-strict: true
2026-12-14T09:37:03.7890458Z   ssh-user: git
2026-12-14T09:37:03.7891190Z   persist-credentials: true
2026-12-14T09:37:03.7891971Z   clean: true
2026-12-14T09:37:03.7892764Z   sparse-checkout-cone-mode: true
2026-12-14T09:37:03.7893785Z   fetch-depth: 1
2026-12-14T09:37:03.7894519Z   fetch-tags: false
2026-12-14T09:37:03.7895255Z   show-progress: true
2026-12-14T09:37:03.7896005Z   lfs: false
2026-12-14T09:37:03.7896758Z   submodules: false
2026-12-14T09:37:03.7897493Z   set-safe-directory: true
2026-12-14T09:37:03.7898368Z   allow-unsafe-pr-checkout: false
2026-12-14T09:37:03.7899451Z ##[endgroup]
2026-12-14T09:37:05.7568226Z Syncing repository: CrispStrobe/bw-board
2026-12-14T09:37:05.7569720Z ##[group]Getting Git version info
2026-12-14T09:37:05.7570120Z Working directory is '/home/runner/work/bw-board/bw-board'
2026-12-14T09:37:05.7570700Z [command]/usr/bin/git version
2026-12-14T09:37:05.9088779Z git version 2.56.1
2026-12-14T09:37:05.9102368Z ##[endgroup]
2026-12-14T09:37:05.9113143Z Temporarily overriding HOME='/home/runner/work/_temp/a443422a-bc58-46f2-8741-bebcdcc8b5af' before making global git config changes
2026-12-14T09:37:05.9114277Z Adding repository directory to the temporary git global config as a safe directory
2026-12-14T09:37:05.9117666Z [command]/usr/bin/git config --global --add safe.directory /home/runner/work/bw-board/bw-board
2026-12-14T09:37:05.9494190Z Deleting the contents of '/home/runner/work/bw-board/bw-board'
2026-12-14T09:37:05.9496499Z ##[group]Initializing the repository
2026-12-14T09:37:05.9497341Z [command]/usr/bin/git init /home/runner/work/bw-board/bw-board
2026-12-14T09:37:06.0573072Z hint: Using 'master' as the name for the initial branch. This default branch name
2026-12-14T09:37:06.0574362Z hint: will change to "main" in Git 3.0. To configure the initial branch name
2026-12-14T09:37:06.0575005Z hint: to use in all of your new repositories, which will suppress this warning,
2026-12-14T09:37:06.0575519Z hint: call:
2026-12-14T09:37:06.0575900Z hint:
2026-12-14T09:37:06.0576305Z hint: 	git config --global init.defaultBranch <name>
2026-12-14T09:37:06.0576717Z hint:
2026-12-14T09:37:06.0577132Z hint: Names commonly chosen instead of 'master' are 'main', 'trunk' and
2026-12-14T09:37:06.0577748Z hint: 'development'. The just-created branch can be renamed via this command:
2026-12-14T09:37:06.0578326Z hint:
2026-12-14T09:37:06.0578645Z hint: 	git branch -m <name>
2026-12-14T09:37:06.0578981Z hint:
2026-12-14T09:37:06.0579485Z hint: Disable this message with "git config set advice.defaultBranchName false"
2026-12-14T09:37:06.0584478Z Initialized empty Git repository in /home/runner/work/bw-board/bw-board/.git/
2026-12-14T09:37:06.0594832Z [command]/usr/bin/git remote add origin https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:06.0649414Z ##[endgroup]
2026-12-14T09:37:06.0650038Z ##[group]Disabling automatic garbage collection
2026-12-14T09:37:06.0652258Z [command]/usr/bin/git config --local gc.auto 0
2026-12-14T09:37:06.0677931Z ##[endgroup]
2026-12-14T09:37:06.0678553Z ##[group]Setting up auth
2026-12-14T09:37:06.0683638Z [command]/usr/bin/git config --local --name-only --get-regexp core\.sshCommand
2026-12-14T09:37:06.0712027Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'core\.sshCommand' && git config --local --unset-all 'core.sshCommand' || :"
2026-12-14T09:37:06.3561774Z [command]/usr/bin/git config --local --name-only --get-regexp http\.https\:\/\/github\.com\/\.extraheader
2026-12-14T09:37:06.3587571Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'http\.https\:\/\/github\.com\/\.extraheader' && git config --local --unset-all 'http.https://github.com/.extraheader' || :"
2026-12-14T09:37:06.3744823Z [command]/usr/bin/git config --local --name-only --get-regexp ^includeIf\.gitdir:
2026-12-14T09:37:06.3764325Z [command]/usr/bin/git submodule foreach --recursive git config --local --show-origin --name-only --get-regexp remote.origin.url
2026-12-14T09:37:06.3913196Z [command]/usr/bin/git config --local http.https://github.com/.extraheader AUTHORIZATION: basic ***
2026-12-14T09:37:06.3940023Z ##[endgroup]
2026-12-14T09:37:06.3940697Z ##[group]Fetching the repository
2026-12-14T09:37:06.3953078Z [command]/usr/bin/git -c protocol.version=2 fetch --no-tags --prune --no-recurse-submodules --depth=1 origin +546418a10db029e89a62e31293bf566f9cb267f4:refs/remotes/pull/883/merge
2026-12-14T09:37:08.5541249Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:08.5541923Z  * [new ref]         546418a10db029e89a62e31293bf566f9cb267f4 -> pull/883/merge
2026-12-14T09:37:08.5545196Z ##[endgroup]
2026-12-14T09:37:08.5545872Z ##[group]Determining the checkout info
2026-12-14T09:37:08.5547457Z ##[endgroup]
2026-12-14T09:37:08.5553030Z [command]/usr/bin/git sparse-checkout disable
2026-12-14T09:37:08.5624406Z [command]/usr/bin/git config --local --unset-all extensions.worktreeConfig
2026-12-14T09:37:08.5647151Z ##[group]Checking out the ref
2026-12-14T09:37:08.5650774Z [command]/usr/bin/git checkout --progress --force refs/remotes/pull/883/merge
2026-12-14T09:37:09.5309938Z Note: switching to 'refs/remotes/pull/883/merge'.
2026-12-14T09:37:09.5310391Z 
2026-12-14T09:37:09.5310613Z You are in 'detached HEAD' state. You can look around, make experimental
2026-12-14T09:37:09.5311114Z changes and commit them, and you can discard any commits you make in this
2026-12-14T09:37:09.5311698Z state without impacting any branches by switching back to a branch.
2026-12-14T09:37:09.5311988Z 
2026-12-14T09:37:09.5312736Z If you want to create a new branch to retain commits you create, you may
2026-12-14T09:37:09.5313232Z do so (now or later) by using -c with the switch command. Example:
2026-12-14T09:37:09.5313770Z 
2026-12-14T09:37:09.5313921Z   git switch -c <new-branch-name>
2026-12-14T09:37:09.5314167Z 
2026-12-14T09:37:09.5314293Z Or undo this operation with:
2026-12-14T09:37:09.5314510Z 
2026-12-14T09:37:09.5314717Z   git switch -
2026-12-14T09:37:09.5314913Z 
2026-12-14T09:37:09.5315242Z Turn off this advice by setting config variable advice.detachedHead to false
2026-12-14T09:37:09.5315600Z 
2026-12-14T09:37:09.5315998Z HEAD is now at 546418a Merge af38f0f266724f9b13e557e9f12afa7bafdeb387 into 2b3520970f9d264c31121fae6b66e89c116eee8f
2026-12-14T09:37:09.5353547Z ##[endgroup]
2026-12-14T09:37:09.5398460Z [command]/usr/bin/git log -1 --format=%H
2026-12-14T09:37:09.5419920Z 546418a10db029e89a62e31293bf566f9cb267f4
2026-12-14T09:37:09.5598821Z ##[group]Run git fetch --no-tags --depth=1 origin 4c468e24833d59bebeae2486593df887289f29a9
2026-12-14T09:37:09.5599471Z [36;1mgit fetch --no-tags --depth=1 origin 4c468e24833d59bebeae2486593df887289f29a9[0m
2026-12-14T09:37:10.1004207Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:10.1004600Z ##[endgroup]
2026-12-14T09:37:10.6269939Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:10.6270548Z  * branch            4c468e24833d59bebeae2486593df887289f29a9 -> FETCH_HEAD
2026-12-14T09:37:10.6313680Z ##[group]Run git fetch --no-tags --depth=1 origin 0f78a4a873f3126c24717903ab09de1a34031c2c
2026-12-14T09:37:10.6314221Z [36;1mgit fetch --no-tags --depth=1 origin 0f78a4a873f3126c24717903ab09de1a34031c2c[0m
2026-12-14T09:37:10.6342219Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:10.6342491Z ##[endgroup]
2026-12-14T09:37:11.1438839Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:11.1439369Z  * branch            0f78a4a873f3126c24717903ab09de1a34031c2c -> FETCH_HEAD
2026-12-14T09:37:11.1474483Z ##[group]Run git fetch --no-tags --depth=1 origin c3ada315e9dfc51cd70ac6403d9e1ab18a0faf5c
2026-12-14T09:37:11.1475022Z [36;1mgit fetch --no-tags --depth=1 origin c3ada315e9dfc51cd70ac6403d9e1ab18a0faf5c[0m
2026-12-14T09:37:11.1502840Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:11.1503190Z ##[endgroup]
2026-12-14T09:37:11.6474963Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:11.6475523Z  * branch            c3ada315e9dfc51cd70ac6403d9e1ab18a0faf5c -> FETCH_HEAD
2026-12-14T09:37:11.6513022Z ##[group]Run git fetch --no-tags --depth=1 origin 8f1be780b191176ff1d3789b38e2c73e48041198
2026-12-14T09:37:11.6513737Z [36;1mgit fetch --no-tags --depth=1 origin 8f1be780b191176ff1d3789b38e2c73e48041198[0m
2026-12-14T09:37:11.6514192Z [36;1mgit fetch --no-tags --depth=1 origin c9a22a1b173aa5f2fc41f8edf4a97a8fbfab5cc2[0m
2026-12-14T09:37:11.6552199Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:11.6552643Z ##[endgroup]
2026-12-14T09:37:12.1694642Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:12.1695351Z  * branch            8f1be780b191176ff1d3789b38e2c73e48041198 -> FETCH_HEAD
2026-12-14T09:37:12.6450559Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:12.6451002Z  * branch            c9a22a1b173aa5f2fc41f8edf4a97a8fbfab5cc2 -> FETCH_HEAD
2026-12-14T09:37:12.6496798Z ##[group]Run git fetch --no-tags --depth=1 origin 41db7ba4a0c96076aa6a5e5c74cd70be2a0ad0d7
2026-12-14T09:37:12.6497599Z [36;1mgit fetch --no-tags --depth=1 origin 41db7ba4a0c96076aa6a5e5c74cd70be2a0ad0d7[0m
2026-12-14T09:37:12.6526117Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:12.6526423Z ##[endgroup]
2026-12-14T09:37:13.1326656Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:13.1327400Z  * branch              41db7ba4a0c96076aa6a5e5c74cd70be2a0ad0d7 -> FETCH_HEAD
2026-12-14T09:37:13.1362675Z ##[group]Run git fetch --no-tags --depth=1 origin a6f605280f778b2bc409ef97ac3b40e15874530c
2026-12-14T09:37:13.1363217Z [36;1mgit fetch --no-tags --depth=1 origin a6f605280f778b2bc409ef97ac3b40e15874530c[0m
2026-12-14T09:37:13.1392875Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:13.1393461Z ##[endgroup]
2026-12-14T09:37:13.7148470Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:13.7156017Z  * branch              a6f605280f778b2bc409ef97ac3b40e15874530c -> FETCH_HEAD
2026-12-14T09:37:13.7193772Z ##[group]Run git fetch --no-tags --depth=1 origin fe1eff2039520536350922a2164c8bbe29404c68
2026-12-14T09:37:13.7194655Z [36;1mgit fetch --no-tags --depth=1 origin fe1eff2039520536350922a2164c8bbe29404c68[0m
2026-12-14T09:37:13.7226202Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:13.7226484Z ##[endgroup]
2026-12-14T09:37:14.2302915Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:14.2303708Z  * branch              fe1eff2039520536350922a2164c8bbe29404c68 -> FETCH_HEAD
2026-12-14T09:37:14.2340938Z ##[group]Run git fetch --no-tags --depth=1 origin 46de3726abe68cb8ff106ddb4131f5d0b7bd7578
2026-12-14T09:37:14.2341500Z [36;1mgit fetch --no-tags --depth=1 origin 46de3726abe68cb8ff106ddb4131f5d0b7bd7578[0m
2026-12-14T09:37:14.2371706Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:14.2371989Z ##[endgroup]
2026-12-14T09:37:14.7128844Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:14.7129505Z  * branch              46de3726abe68cb8ff106ddb4131f5d0b7bd7578 -> FETCH_HEAD
2026-12-14T09:37:14.7175080Z ##[group]Run git fetch --no-tags --depth=1 origin ccc6dcd8dab4caf7fa0010acf45ed341e6ad5389
2026-12-14T09:37:14.7175846Z [36;1mgit fetch --no-tags --depth=1 origin ccc6dcd8dab4caf7fa0010acf45ed341e6ad5389[0m
2026-12-14T09:37:14.7215899Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:14.7216188Z ##[endgroup]
2026-12-14T09:37:15.2520324Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:15.2520774Z  * branch              ccc6dcd8dab4caf7fa0010acf45ed341e6ad5389 -> FETCH_HEAD
2026-12-14T09:37:15.2557039Z ##[group]Run git fetch --no-tags --depth=1 origin 39dbc822117fa3c3af5fe08901baed0081e09964
2026-12-14T09:37:15.2557561Z [36;1mgit fetch --no-tags --depth=1 origin 39dbc822117fa3c3af5fe08901baed0081e09964[0m
2026-12-14T09:37:15.2585631Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:15.2585999Z ##[endgroup]
2026-12-14T09:37:15.7765913Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:15.7766321Z  * branch              39dbc822117fa3c3af5fe08901baed0081e09964 -> FETCH_HEAD
2026-12-14T09:37:15.7800720Z ##[group]Run git fetch --no-tags --depth=1 origin dbc638038482c47c0b1924b43e24ea49adddc447
2026-12-14T09:37:15.7801249Z [36;1mgit fetch --no-tags --depth=1 origin dbc638038482c47c0b1924b43e24ea49adddc447[0m
2026-12-14T09:37:15.7829552Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:15.7829862Z ##[endgroup]
2026-12-14T09:37:16.2747882Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:16.2748347Z  * branch              dbc638038482c47c0b1924b43e24ea49adddc447 -> FETCH_HEAD
2026-12-14T09:37:16.2782239Z ##[group]Run git fetch --no-tags --depth=1 origin 9896ba218102330a4990a2c6c8f0401880a0e920
2026-12-14T09:37:16.2782775Z [36;1mgit fetch --no-tags --depth=1 origin 9896ba218102330a4990a2c6c8f0401880a0e920[0m
2026-12-14T09:37:16.2811155Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:16.2811438Z ##[endgroup]
2026-12-14T09:37:16.8156232Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:16.8156757Z  * branch              9896ba218102330a4990a2c6c8f0401880a0e920 -> FETCH_HEAD
2026-12-14T09:37:16.8195530Z ##[group]Run git fetch --no-tags --depth=1 origin ef2a73594948dffde48df000f5c6a6bf70662755
2026-12-14T09:37:16.8196063Z [36;1mgit fetch --no-tags --depth=1 origin ef2a73594948dffde48df000f5c6a6bf70662755[0m
2026-12-14T09:37:16.8225345Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:16.8225610Z ##[endgroup]
2026-12-14T09:37:17.3215496Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:17.3216499Z  * branch              ef2a73594948dffde48df000f5c6a6bf70662755 -> FETCH_HEAD
2026-12-14T09:37:17.3249224Z ##[group]Run git fetch --no-tags --depth=1 origin a36c3687ebba1bfe541e7d33dfa63fbba399c5b2
2026-12-14T09:37:17.3249784Z [36;1mgit fetch --no-tags --depth=1 origin a36c3687ebba1bfe541e7d33dfa63fbba399c5b2[0m
2026-12-14T09:37:17.3277315Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:17.3277637Z ##[endgroup]
2026-12-14T09:37:17.8558481Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:17.8559170Z  * branch              a36c3687ebba1bfe541e7d33dfa63fbba399c5b2 -> FETCH_HEAD
2026-12-14T09:37:17.8601262Z ##[group]Run git fetch --no-tags --depth=1 origin 7891a5c1f9ca242a86a6fcd39a61b5bc29e8d247
2026-12-14T09:37:17.8602060Z [36;1mgit fetch --no-tags --depth=1 origin 7891a5c1f9ca242a86a6fcd39a61b5bc29e8d247[0m
2026-12-14T09:37:17.8630585Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:17.8630884Z ##[endgroup]
2026-12-14T09:37:18.3982279Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:18.3982719Z  * branch              7891a5c1f9ca242a86a6fcd39a61b5bc29e8d247 -> FETCH_HEAD
2026-12-14T09:37:18.4016740Z ##[group]Run git fetch --no-tags --depth=1 origin 59b528bf0a0dbc5dc7bbc0416c9ade035fca78d5
2026-12-14T09:37:18.4017319Z [36;1mgit fetch --no-tags --depth=1 origin 59b528bf0a0dbc5dc7bbc0416c9ade035fca78d5[0m
2026-12-14T09:37:18.4045079Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:18.4045395Z ##[endgroup]
2026-12-14T09:37:18.9161489Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:18.9162029Z  * branch              59b528bf0a0dbc5dc7bbc0416c9ade035fca78d5 -> FETCH_HEAD
2026-12-14T09:37:18.9196518Z ##[group]Run git fetch --no-tags --depth=1 origin 15f010c92b5227622b76da815bd47000e28a988c
2026-12-14T09:37:18.9197095Z [36;1mgit fetch --no-tags --depth=1 origin 15f010c92b5227622b76da815bd47000e28a988c[0m
2026-12-14T09:37:18.9226931Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:18.9227224Z ##[endgroup]
2026-12-14T09:37:19.4140312Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:19.4141279Z  * branch              15f010c92b5227622b76da815bd47000e28a988c -> FETCH_HEAD
2026-12-14T09:37:19.4187332Z ##[group]Run git fetch --no-tags --depth=1 origin 57548693306523025b43787b50337451cd0c6079
2026-12-14T09:37:19.4187881Z [36;1mgit fetch --no-tags --depth=1 origin 57548693306523025b43787b50337451cd0c6079[0m
2026-12-14T09:37:19.4216326Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:19.4216683Z ##[endgroup]
2026-12-14T09:37:19.9183702Z From https://github.com/CrispStrobe/bw-board
2026-12-14T09:37:19.9184296Z  * branch              57548693306523025b43787b50337451cd0c6079 -> FETCH_HEAD
2026-12-14T09:37:19.9380214Z ##[group]Run actions/checkout@11d5960a326750d5838078e36cf38b85af677262
2026-12-14T09:37:19.9380491Z with:
2026-12-14T09:37:19.9380661Z   repository: CrispStrobe/emu8051-stc
2026-12-14T09:37:19.9380870Z   ref: b3d28a7a45d5a49ca14e702f75f9f49d09b58e74
2026-12-14T09:37:19.9381073Z   path: emu8051-stc
2026-12-14T09:37:19.9382889Z   token: ***
2026-12-14T09:37:19.9383036Z   ssh-strict: true
2026-12-14T09:37:19.9383184Z   ssh-user: git
2026-12-14T09:37:19.9383530Z   persist-credentials: true
2026-12-14T09:37:19.9383704Z   clean: true
2026-12-14T09:37:19.9383864Z   sparse-checkout-cone-mode: true
2026-12-14T09:37:19.9384043Z   fetch-depth: 1
2026-12-14T09:37:19.9384185Z   fetch-tags: false
2026-12-14T09:37:19.9384348Z   show-progress: true
2026-12-14T09:37:19.9384498Z   lfs: false
2026-12-14T09:37:19.9384632Z   submodules: false
2026-12-14T09:37:19.9384783Z   set-safe-directory: true
2026-12-14T09:37:19.9384961Z   allow-unsafe-pr-checkout: false
2026-12-14T09:37:19.9385136Z ##[endgroup]
2026-12-14T09:37:20.0026035Z Syncing repository: CrispStrobe/emu8051-stc
2026-12-14T09:37:20.0026948Z ##[group]Getting Git version info
2026-12-14T09:37:20.0027496Z Working directory is '/home/runner/work/bw-board/bw-board/emu8051-stc'
2026-12-14T09:37:20.0044781Z [command]/usr/bin/git version
2026-12-14T09:37:20.0074933Z git version 2.56.1
2026-12-14T09:37:20.0088130Z ##[endgroup]
2026-12-14T09:37:20.0097870Z Temporarily overriding HOME='/home/runner/work/_temp/51e8ae98-d59c-483f-a7eb-fdc78c5f63c3' before making global git config changes
2026-12-14T09:37:20.0098742Z Adding repository directory to the temporary git global config as a safe directory
2026-12-14T09:37:20.0101545Z [command]/usr/bin/git config --global --add safe.directory /home/runner/work/bw-board/bw-board/emu8051-stc
2026-12-14T09:37:20.0130410Z ##[group]Initializing the repository
2026-12-14T09:37:20.0131654Z [command]/usr/bin/git init /home/runner/work/bw-board/bw-board/emu8051-stc
2026-12-14T09:37:20.0159134Z hint: Using 'master' as the name for the initial branch. This default branch name
2026-12-14T09:37:20.0159847Z hint: will change to "main" in Git 3.0. To configure the initial branch name
2026-12-14T09:37:20.0160262Z hint: to use in all of your new repositories, which will suppress this warning,
2026-12-14T09:37:20.0160559Z hint: call:
2026-12-14T09:37:20.0160754Z hint:
2026-12-14T09:37:20.0160961Z hint: 	git config --global init.defaultBranch <name>
2026-12-14T09:37:20.0161341Z hint:
2026-12-14T09:37:20.0161624Z hint: Names commonly chosen instead of 'master' are 'main', 'trunk' and
2026-12-14T09:37:20.0161998Z hint: 'development'. The just-created branch can be renamed via this command:
2026-12-14T09:37:20.0162319Z hint:
2026-12-14T09:37:20.0162494Z hint: 	git branch -m <name>
2026-12-14T09:37:20.0162700Z hint:
2026-12-14T09:37:20.0162944Z hint: Disable this message with "git config set advice.defaultBranchName false"
2026-12-14T09:37:20.0163575Z Initialized empty Git repository in /home/runner/work/bw-board/bw-board/emu8051-stc/.git/
2026-12-14T09:37:20.0169679Z [command]/usr/bin/git remote add origin https://github.com/CrispStrobe/emu8051-stc
2026-12-14T09:37:20.0193162Z ##[endgroup]
2026-12-14T09:37:20.0193768Z ##[group]Disabling automatic garbage collection
2026-12-14T09:37:20.0195938Z [command]/usr/bin/git config --local gc.auto 0
2026-12-14T09:37:20.0217162Z ##[endgroup]
2026-12-14T09:37:20.0217572Z ##[group]Setting up auth
2026-12-14T09:37:20.0222318Z [command]/usr/bin/git config --local --name-only --get-regexp core\.sshCommand
2026-12-14T09:37:20.0243710Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'core\.sshCommand' && git config --local --unset-all 'core.sshCommand' || :"
2026-12-14T09:37:20.0416593Z [command]/usr/bin/git config --local --name-only --get-regexp http\.https\:\/\/github\.com\/\.extraheader
2026-12-14T09:37:20.0439778Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'http\.https\:\/\/github\.com\/\.extraheader' && git config --local --unset-all 'http.https://github.com/.extraheader' || :"
2026-12-14T09:37:20.0622885Z [command]/usr/bin/git config --local --name-only --get-regexp ^includeIf\.gitdir:
2026-12-14T09:37:20.0649335Z [command]/usr/bin/git submodule foreach --recursive git config --local --show-origin --name-only --get-regexp remote.origin.url
2026-12-14T09:37:20.0810628Z [command]/usr/bin/git config --local http.https://github.com/.extraheader AUTHORIZATION: basic ***
2026-12-14T09:37:20.0842996Z ##[endgroup]
2026-12-14T09:37:20.0850540Z ##[group]Fetching the repository
2026-12-14T09:37:20.0851036Z [command]/usr/bin/git -c protocol.version=2 fetch --no-tags --prune --no-recurse-submodules --depth=1 origin b3d28a7a45d5a49ca14e702f75f9f49d09b58e74
2026-12-14T09:37:20.3094573Z From https://github.com/CrispStrobe/emu8051-stc
2026-12-14T09:37:20.3095045Z  * branch            b3d28a7a45d5a49ca14e702f75f9f49d09b58e74 -> FETCH_HEAD
2026-12-14T09:37:20.3098865Z ##[endgroup]
2026-12-14T09:37:20.3099294Z ##[group]Determining the checkout info
2026-12-14T09:37:20.3100959Z ##[endgroup]
2026-12-14T09:37:20.3104963Z [command]/usr/bin/git sparse-checkout disable
2026-12-14T09:37:20.3135991Z [command]/usr/bin/git config --local --unset-all extensions.worktreeConfig
2026-12-14T09:37:20.3164211Z ##[group]Checking out the ref
2026-12-14T09:37:20.3167516Z [command]/usr/bin/git checkout --progress --force b3d28a7a45d5a49ca14e702f75f9f49d09b58e74
2026-12-14T09:37:20.3303647Z Note: switching to 'b3d28a7a45d5a49ca14e702f75f9f49d09b58e74'.
2026-12-14T09:37:20.3303926Z 
2026-12-14T09:37:20.3304132Z You are in 'detached HEAD' state. You can look around, make experimental
2026-12-14T09:37:20.3304595Z changes and commit them, and you can discard any commits you make in this
2026-12-14T09:37:20.3305337Z state without impacting any branches by switching back to a branch.
2026-12-14T09:37:20.3305608Z 
2026-12-14T09:37:20.3305779Z If you want to create a new branch to retain commits you create, you may
2026-12-14T09:37:20.3306181Z do so (now or later) by using -c with the switch command. Example:
2026-12-14T09:37:20.3306428Z 
2026-12-14T09:37:20.3306542Z   git switch -c <new-branch-name>
2026-12-14T09:37:20.3306704Z 
2026-12-14T09:37:20.3306806Z Or undo this operation with:
2026-12-14T09:37:20.3306952Z 
2026-12-14T09:37:20.3307046Z   git switch -
2026-12-14T09:37:20.3307169Z 
2026-12-14T09:37:20.3307398Z Turn off this advice by setting config variable advice.detachedHead to false
2026-12-14T09:37:20.3307717Z 
2026-12-14T09:37:20.3307890Z HEAD is now at b3d28a7 Rebuild qualified STC15 firmware and reset WASM
2026-12-14T09:37:20.3308782Z ##[endgroup]
2026-12-14T09:37:20.3335772Z [command]/usr/bin/git log -1 --format=%H
2026-12-14T09:37:20.3353838Z b3d28a7a45d5a49ca14e702f75f9f49d09b58e74
2026-12-14T09:37:20.3435457Z ##[group]Run echo '{"type":"commonjs"}' > emu8051-stc/package.json
2026-12-14T09:37:20.3435790Z [36;1mecho '{"type":"commonjs"}' > emu8051-stc/package.json[0m
2026-12-14T09:37:20.3464626Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:20.3464858Z ##[endgroup]
2026-12-14T09:37:20.3569837Z ##[group]Run actions/checkout@11d5960a326750d5838078e36cf38b85af677262
2026-12-14T09:37:20.3570117Z with:
2026-12-14T09:37:20.3570301Z   repository: CrispStrobe/blinkenrocket-firmware
2026-12-14T09:37:20.3570546Z   ref: 813e2656f38f9f41180ecde1783e26e49035dac9
2026-12-14T09:37:20.3570774Z   path: blinkenrocket-firmware
2026-12-14T09:37:20.3570970Z   persist-credentials: false
2026-12-14T09:37:20.3572899Z   token: ***
2026-12-14T09:37:20.3573062Z   ssh-strict: true
2026-12-14T09:37:20.3573219Z   ssh-user: git
2026-12-14T09:37:20.3573534Z   clean: true
2026-12-14T09:37:20.3573704Z   sparse-checkout-cone-mode: true
2026-12-14T09:37:20.3573915Z   fetch-depth: 1
2026-12-14T09:37:20.3574073Z   fetch-tags: false
2026-12-14T09:37:20.3574231Z   show-progress: true
2026-12-14T09:37:20.3574388Z   lfs: false
2026-12-14T09:37:20.3574531Z   submodules: false
2026-12-14T09:37:20.3574690Z   set-safe-directory: true
2026-12-14T09:37:20.3574881Z   allow-unsafe-pr-checkout: false
2026-12-14T09:37:20.3575107Z ##[endgroup]
2026-12-14T09:37:20.4241716Z Syncing repository: CrispStrobe/blinkenrocket-firmware
2026-12-14T09:37:20.4246412Z ##[group]Getting Git version info
2026-12-14T09:37:20.4246931Z Working directory is '/home/runner/work/bw-board/bw-board/blinkenrocket-firmware'
2026-12-14T09:37:20.4268579Z [command]/usr/bin/git version
2026-12-14T09:37:20.4298734Z git version 2.56.1
2026-12-14T09:37:20.4310794Z ##[endgroup]
2026-12-14T09:37:20.4319781Z Temporarily overriding HOME='/home/runner/work/_temp/908c6128-75ed-498f-b88d-44b35855cdd6' before making global git config changes
2026-12-14T09:37:20.4320687Z Adding repository directory to the temporary git global config as a safe directory
2026-12-14T09:37:20.4322501Z [command]/usr/bin/git config --global --add safe.directory /home/runner/work/bw-board/bw-board/blinkenrocket-firmware
2026-12-14T09:37:20.4347215Z ##[group]Initializing the repository
2026-12-14T09:37:20.4350915Z [command]/usr/bin/git init /home/runner/work/bw-board/bw-board/blinkenrocket-firmware
2026-12-14T09:37:20.4375759Z hint: Using 'master' as the name for the initial branch. This default branch name
2026-12-14T09:37:20.4376146Z hint: will change to "main" in Git 3.0. To configure the initial branch name
2026-12-14T09:37:20.4376499Z hint: to use in all of your new repositories, which will suppress this warning,
2026-12-14T09:37:20.4376792Z hint: call:
2026-12-14T09:37:20.4376962Z hint:
2026-12-14T09:37:20.4377154Z hint: 	git config --global init.defaultBranch <name>
2026-12-14T09:37:20.4377371Z hint:
2026-12-14T09:37:20.4377627Z hint: Names commonly chosen instead of 'master' are 'main', 'trunk' and
2026-12-14T09:37:20.4377971Z hint: 'development'. The just-created branch can be renamed via this command:
2026-12-14T09:37:20.4378361Z hint:
2026-12-14T09:37:20.4378516Z hint: 	git branch -m <name>
2026-12-14T09:37:20.4378691Z hint:
2026-12-14T09:37:20.4378926Z hint: Disable this message with "git config set advice.defaultBranchName false"
2026-12-14T09:37:20.4379474Z Initialized empty Git repository in /home/runner/work/bw-board/bw-board/blinkenrocket-firmware/.git/
2026-12-14T09:37:20.4383717Z [command]/usr/bin/git remote add origin https://github.com/CrispStrobe/blinkenrocket-firmware
2026-12-14T09:37:20.4408121Z ##[endgroup]
2026-12-14T09:37:20.4408451Z ##[group]Disabling automatic garbage collection
2026-12-14T09:37:20.4412136Z [command]/usr/bin/git config --local gc.auto 0
2026-12-14T09:37:20.4434530Z ##[endgroup]
2026-12-14T09:37:20.4434817Z ##[group]Setting up auth
2026-12-14T09:37:20.4441637Z [command]/usr/bin/git config --local --name-only --get-regexp core\.sshCommand
2026-12-14T09:37:20.4465558Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'core\.sshCommand' && git config --local --unset-all 'core.sshCommand' || :"
2026-12-14T09:37:20.4642025Z [command]/usr/bin/git config --local --name-only --get-regexp http\.https\:\/\/github\.com\/\.extraheader
2026-12-14T09:37:20.4669024Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'http\.https\:\/\/github\.com\/\.extraheader' && git config --local --unset-all 'http.https://github.com/.extraheader' || :"
2026-12-14T09:37:20.4834236Z [command]/usr/bin/git config --local --name-only --get-regexp ^includeIf\.gitdir:
2026-12-14T09:37:20.4856163Z [command]/usr/bin/git submodule foreach --recursive git config --local --show-origin --name-only --get-regexp remote.origin.url
2026-12-14T09:37:20.5016417Z [command]/usr/bin/git config --local http.https://github.com/.extraheader AUTHORIZATION: basic ***
2026-12-14T09:37:20.5041428Z ##[endgroup]
2026-12-14T09:37:20.5042375Z ##[group]Fetching the repository
2026-12-14T09:37:20.5047770Z [command]/usr/bin/git -c protocol.version=2 fetch --no-tags --prune --no-recurse-submodules --depth=1 origin 813e2656f38f9f41180ecde1783e26e49035dac9
2026-12-14T09:37:20.7193183Z From https://github.com/CrispStrobe/blinkenrocket-firmware
2026-12-14T09:37:20.7193908Z  * branch            813e2656f38f9f41180ecde1783e26e49035dac9 -> FETCH_HEAD
2026-12-14T09:37:20.7197710Z ##[endgroup]
2026-12-14T09:37:20.7198030Z ##[group]Determining the checkout info
2026-12-14T09:37:20.7199253Z ##[endgroup]
2026-12-14T09:37:20.7203449Z [command]/usr/bin/git sparse-checkout disable
2026-12-14T09:37:20.7241850Z [command]/usr/bin/git config --local --unset-all extensions.worktreeConfig
2026-12-14T09:37:20.7264425Z ##[group]Checking out the ref
2026-12-14T09:37:20.7267381Z [command]/usr/bin/git checkout --progress --force 813e2656f38f9f41180ecde1783e26e49035dac9
2026-12-14T09:37:20.7344022Z Note: switching to '813e2656f38f9f41180ecde1783e26e49035dac9'.
2026-12-14T09:37:20.7344437Z 
2026-12-14T09:37:20.7344774Z You are in 'detached HEAD' state. You can look around, make experimental
2026-12-14T09:37:20.7345666Z changes and commit them, and you can discard any commits you make in this
2026-12-14T09:37:20.7346204Z state without impacting any branches by switching back to a branch.
2026-12-14T09:37:20.7346492Z 
2026-12-14T09:37:20.7346730Z If you want to create a new branch to retain commits you create, you may
2026-12-14T09:37:20.7347216Z do so (now or later) by using -c with the switch command. Example:
2026-12-14T09:37:20.7347474Z 
2026-12-14T09:37:20.7347610Z   git switch -c <new-branch-name>
2026-12-14T09:37:20.7347804Z 
2026-12-14T09:37:20.7347913Z Or undo this operation with:
2026-12-14T09:37:20.7348085Z 
2026-12-14T09:37:20.7348168Z   git switch -
2026-12-14T09:37:20.7348293Z 
2026-12-14T09:37:20.7348496Z Turn off this advice by setting config variable advice.detachedHead to false
2026-12-14T09:37:20.7348816Z 
2026-12-14T09:37:20.7349104Z HEAD is now at 813e265 Missed some parts for AS display version
2026-12-14T09:37:20.7350247Z ##[endgroup]
2026-12-14T09:37:20.7377712Z [command]/usr/bin/git log -1 --format=%H
2026-12-14T09:37:20.7395361Z 813e2656f38f9f41180ecde1783e26e49035dac9
2026-12-14T09:37:20.7400750Z ##[group]Removing auth
2026-12-14T09:37:20.7403595Z [command]/usr/bin/git config --local --name-only --get-regexp core\.sshCommand
2026-12-14T09:37:20.7425547Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'core\.sshCommand' && git config --local --unset-all 'core.sshCommand' || :"
2026-12-14T09:37:20.7575921Z [command]/usr/bin/git config --local --name-only --get-regexp http\.https\:\/\/github\.com\/\.extraheader
2026-12-14T09:37:20.7599460Z http.https://github.com/.extraheader
2026-12-14T09:37:20.7604804Z [command]/usr/bin/git config --local --unset-all http.https://github.com/.extraheader
2026-12-14T09:37:20.7626872Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'http\.https\:\/\/github\.com\/\.extraheader' && git config --local --unset-all 'http.https://github.com/.extraheader' || :"
2026-12-14T09:37:20.7773870Z [command]/usr/bin/git config --local --name-only --get-regexp ^includeIf\.gitdir:
2026-12-14T09:37:20.7796418Z [command]/usr/bin/git submodule foreach --recursive git config --local --show-origin --name-only --get-regexp remote.origin.url
2026-12-14T09:37:20.7941423Z ##[endgroup]
2026-12-14T09:37:20.8016278Z ##[group]Run set -euo pipefail
2026-12-14T09:37:20.8016511Z [36;1mset -euo pipefail[0m
2026-12-14T09:37:20.8016865Z [36;1mtest "$(git -C blinkenrocket-firmware rev-parse HEAD)" = 813e2656f38f9f41180ecde1783e26e49035dac9[0m
2026-12-14T09:37:20.8017242Z [36;1mtest ! -e "$RUNNER_TEMP/blinkenrocket-firmware"[0m
2026-12-14T09:37:20.8017560Z [36;1mmv -- blinkenrocket-firmware "$RUNNER_TEMP/blinkenrocket-firmware"[0m
2026-12-14T09:37:20.8017930Z [36;1mtest -s "$RUNNER_TEMP/blinkenrocket-firmware/releases/blinkenrocket_2.1.hex"[0m
2026-12-14T09:37:20.8018411Z [36;1mprintf 'BLINKENROCKET_HEX=%s/releases/blinkenrocket_2.1.hex\n' "$RUNNER_TEMP/blinkenrocket-firmware" >> "$GITHUB_ENV"[0m
2026-12-14T09:37:20.8049946Z shell: /usr/bin/bash --noprofile --norc -e -o pipefail {0}
2026-12-14T09:37:20.8050203Z ##[endgroup]
2026-12-14T09:37:20.8173198Z ##[group]Run actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020
2026-12-14T09:37:20.8173719Z with:
2026-12-14T09:37:20.8173876Z   node-version: 22
2026-12-14T09:37:20.8174086Z   always-auth: false
2026-12-14T09:37:20.8174250Z   check-latest: false
2026-12-14T09:37:20.8176132Z   token: ***
2026-12-14T09:37:20.8176294Z env:
2026-12-14T09:37:20.8176578Z   BLINKENROCKET_HEX: /home/runner/work/_temp/blinkenrocket-firmware/releases/blinkenrocket_2.1.hex
2026-12-14T09:37:20.8176908Z ##[endgroup]
2026-12-14T09:37:21.0844505Z Found in cache @ /opt/hostedtoolcache/node/22.23.5/x64
2026-12-14T09:37:21.0848341Z (node:2719) [DEP0040] DeprecationWarning: The `punycode` module is deprecated. Please use a userland alternative instead.
2026-12-14T09:37:21.0848911Z (Use `node --trace-deprecation ...` to show where the warning was created)
2026-12-14T09:37:21.0850233Z ##[group]Environment details
2026-12-14T09:37:25.2220833Z node: v22.23.5
2026-12-14T09:37:25.2221181Z npm: 10.9.9
2026-12-14T09:37:25.2221460Z yarn: 1.22.22
2026-12-14T09:37:25.2221896Z ##[endgroup]
2026-12-14T09:37:25.2300369Z ##[group]Run npm install --no-audit --no-fund
2026-12-14T09:37:25.2300638Z [36;1mnpm install --no-audit --no-fund[0m
2026-12-14T09:37:25.2347936Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:25.2348159Z env:
2026-12-14T09:37:25.2348475Z   BLINKENROCKET_HEX: /home/runner/work/_temp/blinkenrocket-firmware/releases/blinkenrocket_2.1.hex
2026-12-14T09:37:25.2348816Z ##[endgroup]
2026-12-14T09:37:26.9031360Z npm warn skipping integrity check for git dependency ssh://git@github.com/CrispStrobe/esp8266js.git
2026-12-14T09:37:26.9031995Z npm warn skipping integrity check for git dependency ssh://git@github.com/CrispStrobe/avr8js.git
2026-12-14T09:37:33.0465279Z 
2026-12-14T09:37:33.0466087Z added 3 packages in 8s
2026-12-14T09:37:33.0766107Z ##[group]Run set -euo pipefail
2026-12-14T09:37:33.0766364Z [36;1mset -euo pipefail[0m
2026-12-14T09:37:33.0766621Z [36;1m# A stalled mirror or dpkg lock must fail this job, not defer the[0m
2026-12-14T09:37:33.0766966Z [36;1m# oracle census indefinitely. timeout also terminates the apt group.[0m
2026-12-14T09:37:33.0767304Z [36;1msudo timeout --signal=TERM --kill-after=15s 4m apt-get \[0m
2026-12-14T09:37:33.0767593Z [36;1m  -o Acquire::http::Timeout=20 \[0m
2026-12-14T09:37:33.0767806Z [36;1m  -o Acquire::https::Timeout=20 \[0m
2026-12-14T09:37:33.0768008Z [36;1m  -o Acquire::Retries=2 \[0m
2026-12-14T09:37:33.0768211Z [36;1m  -o DPkg::Lock::Timeout=30 update[0m
2026-12-14T09:37:33.0768540Z [36;1msudo timeout --signal=TERM --kill-after=15s 6m env DEBIAN_FRONTEND=noninteractive apt-get \[0m
2026-12-14T09:37:33.0768868Z [36;1m  -o Acquire::http::Timeout=20 \[0m
2026-12-14T09:37:33.0769072Z [36;1m  -o Acquire::https::Timeout=20 \[0m
2026-12-14T09:37:33.0769315Z [36;1m  -o Acquire::Retries=2 \[0m
2026-12-14T09:37:33.0769543Z [36;1m  -o DPkg::Lock::Timeout=30 install -y nasm ngspice[0m
2026-12-14T09:37:33.0797727Z shell: /usr/bin/bash -e {0}
2026-12-14T09:37:33.0797956Z env:
2026-12-14T09:37:33.0798268Z   BLINKENROCKET_HEX: /home/runner/work/_temp/blinkenrocket-firmware/releases/blinkenrocket_2.1.hex
2026-12-14T09:37:33.0798599Z ##[endgroup]
2026-12-14T09:37:33.1898145Z Get:1 file:/etc/apt/apt-mirrors.txt Mirrorlist [152 B]
2026-12-14T09:37:33.2102606Z Hit:2 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble InRelease
2026-12-14T09:37:33.2144126Z Get:3 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]
2026-12-14T09:37:33.2191946Z Err:6 https://packages.microsoft.com/ubuntu/24.04/prod noble InRelease
2026-12-14T09:37:33.2193067Z   403  Forbidden [IP: 13.107.246.40 443]
2026-12-14T09:37:33.2206047Z Get:4 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-backports InRelease [126 kB]
2026-12-14T09:37:33.2591224Z Get:5 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security InRelease [126 kB]
2026-12-14T09:37:33.3033871Z Get:7 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/main amd64 Packages [1549 kB]
2026-12-14T09:37:33.3329910Z Get:8 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/main Translation-en [329 kB]
2026-12-14T09:37:33.3463950Z Get:9 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/universe amd64 Packages [1757 kB]
2026-12-14T09:37:33.3978704Z Get:10 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/universe Translation-en [363 kB]
2026-12-14T09:37:33.4028856Z Get:11 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/restricted amd64 Packages [2082 kB]
2026-12-14T09:37:33.4200516Z Get:12 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/restricted Translation-en [471 kB]
2026-12-14T09:37:33.4259656Z Get:13 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/multiverse amd64 Packages [50.7 kB]
2026-12-14T09:37:33.4282685Z Get:14 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-updates/multiverse Translation-en [14.9 kB]
2026-12-14T09:37:33.4310542Z Get:15 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-backports/universe amd64 Packages [31.2 kB]
2026-12-14T09:37:33.4364184Z Get:16 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/main amd64 Packages [1312 kB]
2026-12-14T09:37:33.4526331Z Get:17 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/main Translation-en [259 kB]
2026-12-14T09:37:33.4566454Z Get:18 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/universe amd64 Packages [1294 kB]
2026-12-14T09:37:33.4674778Z Get:19 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/universe Translation-en [273 kB]
2026-12-14T09:37:33.4717637Z Get:20 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/restricted amd64 Packages [1979 kB]
2026-12-14T09:37:33.4848325Z Get:21 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/restricted Translation-en [451 kB]
2026-12-14T09:37:33.4903617Z Get:22 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/multiverse amd64 Packages [54.3 kB]
2026-12-14T09:37:33.4953068Z Get:23 http://us-east-1.ec2.archive.ubuntu.com/ubuntu noble-security/multiverse Translation-en [13.5 kB]
2026-12-14T09:37:44.4716181Z Reading package lists...
2026-12-14T09:37:44.4852738Z E: Failed to fetch https://packages.microsoft.com/ubuntu/24.04/prod/dists/noble/InRelease  403  Forbidden [IP: 13.107.246.40 443]
2026-12-14T09:37:44.4853596Z E: The repository 'https://packages.microsoft.com/ubuntu/24.04/prod noble InRelease' is no longer signed.
2026-12-14T09:37:44.4880447Z ##[error]Process completed with exit code 100.
2026-12-14T09:37:44.5002702Z Post job cleanup.
2026-12-14T09:37:44.5721211Z Post job cleanup.
2026-12-14T09:37:44.6399329Z [command]/usr/bin/git version
2026-12-14T09:37:44.6430088Z git version 2.56.1
2026-12-14T09:37:44.6455856Z Temporarily overriding HOME='/home/runner/work/_temp/5c6c3400-c06e-4782-a0ce-bcc266c3ec11' before making global git config changes
2026-12-14T09:37:44.6456791Z Adding repository directory to the temporary git global config as a safe directory
2026-12-14T09:37:44.6458645Z [command]/usr/bin/git config --global --add safe.directory /home/runner/work/bw-board/bw-board/emu8051-stc
2026-12-14T09:37:44.6488570Z [command]/usr/bin/git config --local --name-only --get-regexp core\.sshCommand
2026-12-14T09:37:44.6515142Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'core\.sshCommand' && git config --local --unset-all 'core.sshCommand' || :"
2026-12-14T09:37:44.6680079Z fatal: No url found for submodule path 'corpus/mogoreanu-8x16' in .gitmodules
2026-12-14T09:37:44.6713073Z ##[warning]The process '/usr/bin/git' failed with exit code 128
2026-12-14T09:37:44.6819008Z Post job cleanup.
2026-12-14T09:37:44.7535609Z [command]/usr/bin/git version
2026-12-14T09:37:44.7565229Z git version 2.56.1
2026-12-14T09:37:44.7593679Z Temporarily overriding HOME='/home/runner/work/_temp/af7ae1e5-2bdc-4538-a4db-49a41a97fb93' before making global git config changes
2026-12-14T09:37:44.7594403Z Adding repository directory to the temporary git global config as a safe directory
2026-12-14T09:37:44.7598172Z [command]/usr/bin/git config --global --add safe.directory /home/runner/work/bw-board/bw-board
2026-12-14T09:37:44.7632278Z [command]/usr/bin/git config --local --name-only --get-regexp core\.sshCommand
2026-12-14T09:37:44.7657463Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'core\.sshCommand' && git config --local --unset-all 'core.sshCommand' || :"
2026-12-14T09:37:44.7850668Z [command]/usr/bin/git config --local --name-only --get-regexp http\.https\:\/\/github\.com\/\.extraheader
2026-12-14T09:37:44.7866555Z http.https://github.com/.extraheader
2026-12-14T09:37:44.7879880Z [command]/usr/bin/git config --local --unset-all http.https://github.com/.extraheader
2026-12-14T09:37:44.7922884Z [command]/usr/bin/git submodule foreach --recursive sh -c "git config --local --name-only --get-regexp 'http\.https\:\/\/github\.com\/\.extraheader' && git config --local --unset-all 'http.https://github.com/.extraheader' || :"
2026-12-14T09:37:44.8117352Z [command]/usr/bin/git config --local --name-only --get-regexp ^includeIf\.gitdir:
2026-12-14T09:37:44.8167194Z [command]/usr/bin/git submodule foreach --recursive git config --local --show-origin --name-only --get-regexp remote.origin.url
2026-12-14T09:37:44.8557896Z Cleaning up orphan processes
2026-12-14T09:37:44.8807479Z ##[warning]Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/checkout@11d5960a326750d5838078e36cf38b85af677262, actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020. For more information see: https://github.blog/changelog/2025-09-19-deprecation-of-node-20-on-github-actions-runners/

```

