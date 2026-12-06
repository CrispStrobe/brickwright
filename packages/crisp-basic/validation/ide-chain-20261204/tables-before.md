# Generated refusal tables

Generated at 4363bdc (before P20-C5) by `node scripts/inventory-ide.mjs --primary-only`. Do not edit by hand.
Line:column positions are physical lines of the decoded locked sources (library lines exclude the inserted `END`).

## SDLIDE (examples/tools/SDLIDE.bbc)

4992 physical lines, 137727 bytes, SHA-256 `9544c4d7e03d287c3c01914ec1b1404bff39eb5bdafdfc9892cddf92ddcb56dc`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 6 | 0 | 0 |  |
| wasm32-wasi/binary64 | 801 | 328 | 797 |  |

### Compiler refusals on native/native-bbcsdl: 6

| Group | Phase | Count |
|---|---|---:|
| star command | P20-C5 | 4 |
| language form: unsupported-sys-call | unassigned | 2 |

#### star command (P20-C5): 4

| Key | Count | Positions | Example |
|---|---:|---|---|
| `*RUN` | 3 | 1567:1, 3450:1, 3456:1 | `OSCLI "RUN lp -c """ + file$ + """"` |
| `*LOWERCASE` | 1 | 4179:20 | `IF Lowercase% THEN *lowercase` |

#### language form: unsupported-sys-call (unassigned): 2

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS "system" is refused: it runs a shell in the renderer process, whose working directory, environment and standard streams differ from the compiled program's` | 2 | 3470:5, 3472:5 | `SYS "system", "xdg-open " + url$ + "&"` |

### Compiler refusals on wasm32-wasi/binary64: 801

| Group | Phase | Count |
|---|---|---:|
| language form: unsupported-system-variable | unassigned | 265 |
| interpreter memory / raw layout | P20-C2 | 252 |
| file I/O | P20-C5 | 159 |
| language form: unsupported-sys-call | unassigned | 107 |
| whole array as a RETURN integer (array address) | P20-C2 | 5 |
| EVAL | P20-C4 | 4 |
| star command | P20-C5 | 4 |
| language form: type | unassigned | 2 |
| language form: unsupported-array-initializer | unassigned | 1 |
| language form: unsupported-syntax | unassigned | 1 |
| indirection operator | P20-C2 | 1 |

#### language form: unsupported-system-variable (unassigned): 265

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 265 | 347:13, 456:27, 457:14, 696:13, 696:24, 713:14, 714:14, 898:29, 898:43, 900:23, 900:37, 906:52, 927:33, 983:13, 983:24, 994:6, 1002:12, 1002:26, 1007:14, 1036:33, 1060:8, 1265:23, 1265:54, 1288:53, 1623:47, 1624:48, 1829:14, 1830:14, 1841:13, 1896:13, 1906:13, 1949:13, 1968:13, 2012:13, 2087:13, 2155:21, 2230:13, 2281:13, 2298:13, 2311:13, 2343:13, 2353:13, 2552:13, 2653:45, 2654:14, 2654:32, 2655:14, 2655:32, 2657:21, 2673:43, 2682:12, 2683:24, 2692:22, 2693:15, 2693:29, 2714:35, 2769:6, 2780:12, 2782:14, 2784:10, 2785:11, 2789:12, 2790:13, 2828:16, 2829:37, 2848:12, 2848:26, 2859:12, 2859:26, 2864:13, 2877:6, 3017:13, 3019:12, 3019:26, 3032:13, 3084:13, 3722:7, 3725:56, 3728:52, 3740:34, 3745:34, 3748:29, 3779:14, 3780:14, 3794:13, 3794:36, 3830:1, 3831:1, 3857:12, 3857:26, 3869:1, 4097:29, 4103:10, 4110:1, 4116:10, 4279:22, 4281:34, 4285:6, 4309:13, 4323:26, 4325:51, 4348:60, 4350:60, 4413:45, 4414:32, 4419:13, 4419:36, 4438:1, 4485:13, 4487:13, 4512:10, 4526:10, 4739:13, 4739:24, 4742:30, 4745:23, 4746:23, 4753:12, 4753:26, 4758:13, 4820:6, 4822:10, 4822:40, 4824:10, 4824:40, 4882:7, 4882:69, 4882:87, 4884:17, 4885:1, 4885:16, 4902:17, 4936:13, 4937:1, 4938:17, 4939:13, dlglib:39:13, dlglib:40:42, dlglib:74:19, dlglib:87:34, dlglib:88:34, dlglib:92:7, dlglib:102:69, dlglib:146:12, dlglib:146:26, dlglib:253:29, dlglib:254:7, dlglib:256:7, dlglib:316:7, dlglib:329:34, dlglib:329:58, dlglib:558:48, dlglib:559:24, dlglib:892:48, dlglib:892:60, dlglib:893:45, dlglib:893:57, dlglib:894:24, dlglib:897:16, dlglib:897:39, dlglib:899:8, dlglib:899:20, dlglib:901:8, dlglib:901:19, dlglib:907:18, dlglib:908:17, dlglib:908:46, dlglib:909:18, dlglib:909:46, dlglib:919:16, dlglib:919:39, dlglib:921:8, dlglib:921:20, dlglib:923:8, dlglib:923:19, dlglib:929:50, dlglib:929:62, dlglib:930:50, dlglib:930:62, dlglib:968:33, dlglib:968:54, dlglib:968:63, dlglib:969:28, dlglib:969:49, dlglib:969:58, dlglib:970:24, dlglib:973:23, dlglib:973:44, dlglib:973:53, dlglib:978:18, dlglib:979:17, dlglib:979:46, dlglib:980:18, dlglib:980:46, dlglib:987:23, dlglib:987:44, dlglib:987:53, dlglib:1016:35, dlglib:1016:56, dlglib:1016:65, dlglib:1017:35, dlglib:1017:56, dlglib:1017:65, dlglib:1064:30, dlglib:1120:33, dlglib:1120:59, dlglib:1122:28, dlglib:1123:50, dlglib:1124:18, dlglib:1142:30, dlglib:1176:30, dlglib:1177:48, dlglib:1178:24, dlglib:1181:43, dlglib:1182:21, dlglib:1184:30, dlglib:1184:77, dlglib:1189:35, dlglib:1190:37, dlglib:1195:10, dlglib:1196:11, dlglib:1203:23, dlglib:1242:31, dlglib:1242:81, dlglib:1246:41, dlglib:1246:82, dlglib:1247:32, dlglib:1247:59, dlglib:1249:38, dlglib:1272:58, dlglib:1283:27, dlglib:1286:27, dlglib:1288:31, dlglib:1288:81, dlglib:1301:19, dlglib:1303:31, dlglib:1303:81, dlglib:1314:62, dlglib:1352:7, dlglib:1352:29, dlglib:1360:10, dlglib:1369:1, dlglib:1370:1, dlglib:1387:7, dlglib:1389:1, dlglib:1393:7, script:24:4, script:25:6, script:25:23, script:26:4, script:27:6, script:47:6, script:47:23, script:48:4, script:57:6, script:59:43, script:61:43, script:70:18, script:70:41, script:71:18, script:71:49, script:72:18, script:72:36, script:73:18, script:73:36 | `C% = (1.5 * @vdu%!220 + 7) AND -8` |

#### interpreter memory / raw layout (P20-C2): 252

| Key | Count | Positions | Example |
|---|---:|---|---|
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 95 | 152:45, 152:64, 461:73, 478:63, 926:33, 1090:27, 1405:4, 1405:20, 1408:4, 1408:16, 1453:4, 1453:20, 1456:4, 1456:16, 1671:38, 1718:47, 1719:6, 1746:4, 1747:4, 1753:4, 1753:16, 1795:4, 1796:4, 1805:4, 1805:16, 2037:13, 2047:9, 2048:33, 2049:33, 2059:4, 2060:4, 2061:4, 3890:6, 3903:7, 3904:6, 3929:6, 3953:9, 3962:6, 3976:6, 3986:4, 3988:7, 3989:6, 3994:47, 3995:45, 4011:9, 4039:6, 4069:6, 4070:6, 4070:46, 4085:6, 4086:6, 4086:46, 4144:4, 4144:24, 4154:4, 4155:33, 4169:4, 4170:4, 4170:22, 4170:38, 4171:4, 4172:7, 4201:41, 4621:49, 4767:33, dlglib:1403:6, dlglib:1409:34, dlglib:1410:6, dlglib:1420:29, script:51:32, script:53:32, script:56:7, script:56:20, script:58:10, script:59:10, script:60:10, script:61:10, script:90:32, script:92:32, script:117:4, sortlib:5:63, sortlib:7:1, sortlib:7:25, sortlib:9:6, sortlib:15:6, sortlib:25:1, sortlib:31:23, sortlib:32:14, sortlib:33:43, sortlib:33:69, stringlib:7:4, stringlib:7:18, stringlib:15:4, stringlib:15:18, utf8lib:31:4 | `IF NOT BB4W% IF @platform% AND &40 Accs%% = ]332 ELSE Accs%% = !332` |
| `indirect PROC/FN call needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 42 | dlglib:130:4, dlglib:142:4, dlglib:189:6, dlglib:190:18, dlglib:191:39, dlglib:205:6, dlglib:206:39, dlglib:225:6, dlglib:236:6, dlglib:243:6, dlglib:269:6, dlglib:271:6, dlglib:273:39, dlglib:292:6, dlglib:300:6, dlglib:306:24, dlglib:368:4, dlglib:371:4, dlglib:372:4, dlglib:374:4, dlglib:604:4, dlglib:609:4, dlglib:789:6, dlglib:790:6, dlglib:904:17, dlglib:905:17, dlglib:933:4, dlglib:975:17, dlglib:976:17, dlglib:995:4, dlglib:996:33, dlglib:1007:4, dlglib:1008:33, dlglib:1020:4, dlglib:1068:17, dlglib:1069:17, dlglib:1087:4, dlglib:1200:43, dlglib:1257:4, dlglib:1290:4, dlglib:1306:4, dlglib:1324:4 | `IF FN(ctl.handler%%)(dlg.x%,dlg.y%,f%%,DLG_GAINFOCUS,0,0)` |
| `PAGE and HIMEM need hosted memory profile 1; wasm32-wasi has no reserved native address range` | 36 | 17:1, 4702:13, dlglib:76:7, dlglib:84:22, dlglib:154:22, dlglib:346:22, dlglib:359:22, dlglib:391:22, dlglib:402:22, dlglib:410:22, dlglib:419:22, dlglib:427:22, dlglib:440:22, dlglib:461:22, dlglib:462:22, dlglib:471:22, dlglib:472:22, dlglib:501:22, dlglib:502:21, dlglib:551:21, dlglib:600:22, dlglib:606:28, dlglib:618:22, dlglib:627:22, dlglib:634:22, dlglib:641:22, dlglib:648:22, dlglib:669:22, dlglib:674:28, dlglib:684:22, dlglib:733:22, dlglib:867:22, dlglib:943:22, dlglib:1030:22, dlglib:1097:22, dlglib:1136:22 | `HIMEM = PAGE + &1000000` |
| `PTR() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 27 | 2046:7, 3886:7, 3952:7, 4066:7, 4074:7, 4082:7, 4090:7, 4142:7, 4153:11, 4153:22, 4166:7, 4173:31, 4766:11, 4766:22, dlglib:510:29, dlglib:510:53, dlglib:539:12, script:116:9, script:116:20, script:119:7, stringlib:6:11, stringlib:6:22, stringlib:14:11, stringlib:14:22, utf8lib:30:9, utf8lib:30:20, utf8lib:33:7 | `t%% = PTR(a$) + R% - 1` |
| `address-of ^ needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 14 | 1401:7, 1449:7, 1744:7, 1793:7, dlglib:394:20, dlglib:503:20, dlglib:552:20, dlglib:694:17, dlglib:744:16, dlglib:878:16, dlglib:954:16, dlglib:1040:16, dlglib:1107:16, dlglib:1149:16 | `p%% = ^Buffer$(CaretY%)` |
| `a routine reference needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 9 | 383:25, 1852:32, 1952:36, 2015:37, 2259:36, 2320:37, 2548:37, 3065:36, 4932:30 | `IDlistbox% = FN_setproc(PROClistclick())` |
| `DIM of a memory block needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 9 | dlglib:34:5, dlglib:683:5, dlglib:732:5, dlglib:866:5, dlglib:942:5, dlglib:1029:5, dlglib:1096:5, dlglib:1135:5, sortlib:6:5 | `DIM d%% DIM(dlg{}) + 2 : d%% = (d%% + 3) AND -4` |
| `PTR() assignment needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 9 | dlglib:505:42, dlglib:507:1, dlglib:507:19, dlglib:536:1, dlglib:537:1, dlglib:554:1, dlglib:1161:20, dlglib:1162:18, dlglib:1571:35 | `LOCAL T%,a$,a$() : PRIVATE t$(),col%() : PTR(col%()) = lb.cols%%` |
| `a structure used as a value needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 5 | 4664:7, 4668:13, 4677:7, 4700:10, dlglib:1160:18 | `WHILE ahead{}` |
| `@fn%() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 3 | sortlib:3:60, sortlib:11:30, sortlib:11:46 | `DEF FN_sortinit(D%, S%) IF (@platform% AND &F) >= 5 THEN = @fn%(14 - (D% <> 0))` |
| `CALL needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 2 | 2150:24, 3240:1 | `IF SortList% C% = N% : CALL Sort%%, d$(1), l%(1)` |
| `the inline assembler needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 1 | sortlib:7:14 | `]^P% = p%% : [OPT 0:nop:] : *HEX 32` |

#### file I/O (P20-C5): 159

| Key | Count | Positions | Example |
|---|---:|---|---|
| `BPUT` | 22 | 1559:1, 1560:27, 1990:1, 1991:1, 1992:1, 2165:1, 2166:1, 2414:1, 2416:1, 2419:1, 2420:1, 2421:1, 2423:1, 2425:1, 2427:1, 2428:1, 2435:1, 2439:1, 2441:1, 3610:1, 4859:1, 4860:1 | `BPUT #F%, 10` |
| `CLOSE` | 21 | 326:1, 365:1, 368:1, 1201:1, 1562:1, 1601:1, 1672:1, 1993:1, 2167:1, 2442:1, 2477:1, 3229:1, 3278:1, 3549:1, 3613:1, 3629:1, 3715:1, 4608:1, 4712:1, 4838:1, 4863:1 | `CLOSE #F%` |
| `BGET#F` | 18 | 1666:6, 2476:11, 3519:19, 3524:6, 3528:6, 3529:6, 3529:21, 3538:48, 3653:6, 3657:7, 3663:7, 3664:4, 3665:6, 3665:21, 4778:4, 4778:17, 4789:10, 4854:35 | `L% = BGET#F% : IF L% = 0 EXIT REPEAT` |
| `GET$#ch BY/TO` | 18 | 364:11, 364:19, 367:11, 367:19, 1667:19, 1667:27, 3525:24, 3525:32, 3529:36, 3529:44, 3537:6, 3538:70, 3628:14, 4789:56, 4834:6, 4851:6, 4857:6, 4857:14 | `BBfile$ = GET$#F% BY EXT#F%` |
| `BPUT#F` | 15 | 3275:1, 3277:1, 3602:1, 3603:1, 3604:1, 3605:1, 3713:1, 3713:14, 3713:32, 3713:51, 3714:1, 3714:14, 3714:32, 3714:51, 4861:23 | `BPUT#F%, SUM(f$());` |
| `PTR#F` | 13 | 3538:13, 3538:27, 3654:14, 3656:1, 3658:1, 3664:21, 3667:1, 3669:1, 4850:6, 4854:18, 4854:52, 4858:1, 4861:7 | `IF a$="" IF PTR#F%>1 THEN PTR#F%=PTR#F%-2 : IF BGET#F%<>BGET#F% a$ = GET$#F%` |
| `OPENIN` | 12 | 319:6, 363:6, 366:6, 1175:6, 1599:6, 1663:6, 2471:6, 3202:6, 3495:6, 3627:6, 4549:9, 4830:6 | `F% = OPENIN(@lib$ + "../examples/keywords.txt")` |
| `INPUT` | 9 | 321:1, 321:18, 323:1, 1671:1, 3204:1, 4570:1, 4774:1, 4779:1, 4786:1 | `INPUT #F%,tip$ : INPUT #F%,tip$` |
| `OPENOUT` | 8 | 1554:6, 1988:7, 2164:7, 2410:7, 3274:6, 3595:6, 3710:6, 4846:16 | `F% = OPENOUT(file$)` |
| `EOF#F` | 6 | 3206:44, 3228:7, 3521:11, 3542:4, 4833:11, 4849:11 | `IF LEFT$(a$,2)="  " OR LEFT$(a$,2)="* " OR EOF#F% IF a$<>STRING$(20," ") THEN` |
| `BGET#` | 4 | 4566:6, 4567:6, 4568:6, 4572:17 | `N% = BGET#file%` |
| `BGET#B` | 4 | 1177:6, 1178:6, 1195:6, 1196:6 | `X% = BGET#B% OR (BGET#B% << 8) OR (BGET#B% << 16) OR (BGET#B% << 24)` |
| `PRINT` | 4 | 1558:1, 2436:29, 3277:13, 3609:1 | `PRINT #F%, a$` |
| `PTR#` | 3 | 2433:15, 4574:1, 4583:1 | `BBCPtr%(I%) = PTR#ch%` |
| `EOF#` | 1 | 4573:7 | `UNTIL EOF#file% OR N%=0` |
| `OPENUP` | 1 | 4845:6 | `F% = OPENUP(f$)` |

#### language form: unsupported-sys-call (unassigned): 107

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 107 | 41:1, 42:1, 47:1, 49:1, 50:1, 60:1, 164:1, 166:1, 461:10, 478:10, 1270:14, 1288:10, 1289:14, 1569:1, 1614:1, 1616:1, 1683:1, 1684:1, 1685:1, 1686:1, 1687:1, 1688:1, 1689:1, 1690:1, 1692:1, 1705:1, 1706:1, 1708:1, 1709:1, 1711:1, 1713:1, 1715:1, 1717:1, 1720:1, 1995:1, 3396:1, 3398:1, 3454:1, 3464:1, 3468:1, 3470:1, 3472:1, 3474:1, 3482:1, 3484:1, 4620:1, 4801:21, 4805:1, 4806:1, 4810:21, 4814:1, 4815:1, 4883:10, 4883:61, 4884:60, 4936:22, 4938:26, 4939:22, 4940:10, 4940:61, 4941:10, dlglib:95:22, dlglib:95:63, dlglib:1399:1, dlglib:1400:1, dlglib:1402:1, dlglib:1404:1, dlglib:1406:1, dlglib:1408:1, dlglib:1411:1, dlglib:1419:1, dlglib:1420:1, dlglib:1421:1, dlglib:1422:1, dlglib:1423:1, dlglib:1424:1, dlglib:1425:1, dlglib:1427:1, script:14:22, script:17:4, script:18:1, script:19:1, script:29:1, script:31:1, script:33:1, script:36:1, script:38:1, script:40:1, script:42:1, script:44:1, script:49:1, script:52:1, script:54:1, script:55:1, script:63:1, script:64:1, script:65:1, script:89:1, script:91:1, script:93:1, script:94:1, script:95:1, script:96:1, script:102:1, script:103:1, script:105:1, script:106:1 | `SYS "SetWindowText", @hwnd%, Title$` |

#### whole array as a RETURN integer (array address) (P20-C2): 5

| Key | Count | Positions | Example |
|---|---:|---|---|
| `whole arrays require an array parameter` | 5 | 2233:37, 2234:37, 2257:37, 3114:38, 4716:37 | `PROC_setlistboxarray(FontDlg%, 103, style$(), 4)` |

#### EVAL (P20-C4): 4

| Key | Count | Positions | Example |
|---|---:|---|---|
| `EVAL` | 4 | 137:27, 3173:23, 4201:4, 4839:44 | `IF ASC(Cmd$) = &22 Cmd$ = EVAL(Cmd$)` |

#### star command (P20-C5): 4

| Key | Count | Positions | Example |
|---|---:|---|---|
| `*RUN` | 3 | 1567:1, 3450:1, 3456:1 | `OSCLI "RUN lp -c """ + file$ + """"` |
| `*LOWERCASE` | 1 | 4179:20 | `IF Lowercase% THEN *lowercase` |

#### language form: type (unassigned): 2

| Key | Count | Positions | Example |
|---|---:|---|---|
| `structure arguments require a structure parameter` | 2 | 4665:23, 4666:19 | `PROC_setptr(behind{}, ep{})` |

#### language form: unsupported-array-initializer (unassigned): 1

| Key | Count | Positions | Example |
|---|---:|---|---|
| `the first array initializer requires parentheses around a user function call` | 1 | 2584:12 | `Click%() = FNmenu(IDPOPUP, menu$(), menu%(), X%, Y%), I% * @vdu%!220 * 2, 0` |

#### language form: unsupported-syntax (unassigned): 1

| Key | Count | Positions | Example |
|---|---:|---|---|
| `statement , is outside the compiled subset` | 1 | 4702:46 | `IF link%% < PAGE OR link%% > HIMEM SYS FNfree, link%%` |

#### indirection operator (P20-C2): 1

| Key | Count | Positions | Example |
|---|---:|---|---|
| `binary ?/! (assignment target)` | 1 | sortlib:7:24 | `]^P% = p%% : [OPT 0:nop:] : *HEX 32` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| EVAL | `EVAL` | 4 | 137, 3173, 4201, 4839 |
| event/error handler | `ON TIME LOCAL` | 16 | 1034, 1284, 1660, 1836, 1944, 2007, 2225, 2306, 2544, 2705, 2873, 3027, 3501, 3773, 4540, 4878 |
| event/error handler | `ON ERROR LOCAL` | 13 | 63, 190, 194, 1590, 3103, 3189, 3216, 3448, 3622, 4947, 4952, 4957, 4960 |
| event/error handler | `ON MOUSE LOCAL` | 12 | 1285, 1837, 1945, 2008, 2226, 2307, 2545, 2706, 2874, 3028, 4542, 4879 |
| event/error handler | `ON ERROR` | 2 | 701, 701 |
| event/error handler | `ON CLOSE` | 1 | 700 |
| event/error handler | `ON MOUSE` | 1 | 704 |
| event/error handler | `ON MOVE` | 1 | 702 |
| event/error handler | `ON MOVE LOCAL` | 1 | 4541 |
| event/error handler | `ON SYS` | 1 | 705 |
| event/error handler | `ON SYS LOCAL` | 1 | 4539 |
| event/error handler | `ON TIME` | 1 | 703 |
| file I/O | `BGET` | 39 | 1177, 1177, 1177, 1177, 1178, 1178, 1178, 1178, 1195, 1196, 1666, 2476, 2476, 2476, 2476, 3519, 3524, 3528, 3529, 3529, 3538, 3538, 3653, 3657, 3663, 3664, 3665, 3665, 4566, 4567, 4568, 4572, 4778, 4778, 4778, 4789, 4789, 4789, 4854 |
| file I/O | `BPUT` | 37 | 1559, 1560, 1990, 1991, 1992, 2165, 2166, 2414, 2416, 2419, 2420, 2421, 2423, 2425, 2427, 2428, 2435, 2439, 2441, 3275, 3277, 3602, 3603, 3604, 3605, 3610, 3713, 3713, 3713, 3713, 3714, 3714, 3714, 3714, 4859, 4860, 4861 |
| file I/O | `PTR` | 35 | 1711, 2037, 2046, 2427, 2428, 2433, 3538, 3538, 3538, 3654, 3656, 3658, 3664, 3667, 3669, 3886, 3952, 4066, 4074, 4082, 4090, 4142, 4153, 4153, 4166, 4173, 4574, 4583, 4766, 4766, 4850, 4854, 4854, 4858, 4861 |
| file I/O | `CLOSE` | 22 | 326, 365, 368, 700, 1201, 1562, 1601, 1672, 1993, 2167, 2442, 2477, 3229, 3278, 3549, 3613, 3629, 3715, 4608, 4712, 4838, 4863 |
| file I/O | `GET$#` | 13 | 364, 367, 1667, 1667, 3525, 3529, 3537, 3538, 3628, 4789, 4834, 4851, 4857 |
| file I/O | `OPENIN` | 12 | 319, 363, 366, 1175, 1599, 1663, 2471, 3202, 3495, 3627, 4549, 4830 |
| file I/O | `EOF` | 9 | 3206, 3228, 3521, 3542, 3657, 3663, 4573, 4833, 4849 |
| file I/O | `INPUT#` | 9 | 321, 321, 323, 1671, 3204, 4570, 4774, 4779, 4786 |
| file I/O | `OPENOUT` | 8 | 1554, 1988, 2164, 2410, 3274, 3595, 3710, 4846 |
| file I/O | `PRINT#` | 4 | 1558, 2436, 3277, 3609 |
| file I/O | `EXT` | 3 | 364, 367, 4861 |
| file I/O | `OPENUP` | 1 | 4845 |
| indirection/address | `binary !` | 123 | 347, 456, 457, 696, 696, 713, 714, 898, 898, 900, 900, 906, 983, 983, 994, 1002, 1002, 1036, 1060, 1265, 1265, 1405, 1405, 1405, 1405, 1408, 1408, 1453, 1453, 1453, 1453, 1456, 1456, 1623, 1624, 1746, 1746, 1747, 1747, 1753, 1753, 1795, 1795, 1796, 1796, 1805, 1805, 1829, 1830, 1841, 1896, 1906, 1949, 1968, 2012, 2087, 2155, 2230, 2281, 2298, 2311, 2343, 2353, 2552, 2584, 2714, 2769, 2780, 2782, 2784, 2785, 2789, 2790, 2828, 2829, 2848, 2848, 2859, 2859, 2864, 2877, 3017, 3019, 3019, 3032, 3084, 3722, 3725, 3728, 3740, 3745, 3748, 3779, 3780, 3857, 3857, 4097, 4103, 4110, 4116, 4279, 4281, 4285, 4309, 4323, 4325, 4348, 4350, 4413, 4414, 4485, 4485, 4487, 4512, 4526, 4739, 4739, 4742, 4745, 4746, 4753, 4753, 4758 |
| indirection/address | `binary ?` | 27 | 927, 2047, 2048, 2049, 2059, 2060, 2061, 3890, 3929, 3953, 3953, 3962, 3976, 3994, 4011, 4011, 4039, 4144, 4170, 4170, 4820, 4822, 4822, 4822, 4824, 4824, 4824 |
| indirection/address | `unary ?` | 23 | 3903, 3904, 3986, 3988, 3989, 3994, 3995, 4011, 4011, 4069, 4070, 4070, 4085, 4086, 4086, 4144, 4154, 4155, 4169, 4170, 4171, 4172, 4767 |
| indirection/address | `unary !` | 8 | 152, 461, 478, 926, 1718, 2037, 4621, 4824 |
| indirection/address | `^ address-of` | 7 | 42, 461, 478, 1401, 1449, 1744, 1793 |
| indirection/address | `unary $` | 5 | 1090, 1671, 1719, 3277, 4201 |
| indirection/address | `unary ] (64-bit)` | 2 | 152, 4822 |
| INSTALL | `dlglib` | 1 | 146 |
| INSTALL | `fnusing` | 1 | 143 |
| INSTALL | `script` | 1 | 147 |
| INSTALL | `sortlib` | 1 | 145 |
| INSTALL | `stringlib` | 1 | 144 |
| INSTALL | `utf8lib` | 1 | 148 |
| interpreter memory | `HIMEM` | 2 | 17, 4702 |
| interpreter memory | `PAGE` | 2 | 17, 4702 |
| native call | `CALL` | 2 | 2150, 3240 |
| OSCLI | `FONT` | 33 | 191, 195, 345, 453, 1839, 1888, 1894, 1904, 1947, 1966, 2010, 2085, 2228, 2274, 2276, 2279, 2296, 2309, 2339, 2341, 2351, 2547, 2550, 2708, 2861, 2876, 3014, 3030, 3082, 4275, 4307, 4756, 4886 |
| OSCLI | `CD` | 6 | 1592, 1594, 3104, 3217, 3218, 3582 |
| OSCLI | `DISPLAY` | 6 | 2697, 2862, 3015, 3725, 3728, 4752 |
| OSCLI | `DEL` | 5 | 1996, 3286, 3293, 4953, 4958 |
| OSCLI | `GSAVE` | 5 | 473, 2688, 2730, 2887, 4740 |
| OSCLI | `SPOOL` | 4 | 349, 355, 3190, 3621 |
| OSCLI | `DELETE` | 3 | 64, 65, 1574 |
| OSCLI | `RUN` | 3 | 1567, 3450, 3456 |
| OSCLI | `(computed)` | 1 | 3191 |
| OSCLI | `KEY` | 1 | 332 |
| PRIVATE | `PRIVATE` | 15 | 1092, 1093, 1309, 1912, 2218, 2366, 3094, 4058, 4267, 4466, 4537, 4802, 4811, 4844, 4888 |
| QUIT | `QUIT` | 4 | 670, 700, 701, 774 |
| star command | `*REFRESH` | 24 | 990, 1013, 1014, 1886, 1900, 1955, 2025, 2030, 2152, 2271, 2292, 2337, 2347, 2742, 2794, 2858, 2897, 2970, 3723, 3766, 3767, 4277, 4303, 4304 |
| star command | `*ESC` | 3 | 14, 4885, 4942 |
| star command | `*SPOOL` | 3 | 361, 3193, 3625 |
| star command | `*LOWERCASE` | 2 | 4179, 4211 |
| star command | `*CD` | 1 | 3623 |
| star command | `*FONT` | 1 | 4935 |
| star command | `*KEY` | 1 | 16 |
| star command | `*SYS` | 1 | 15 |
| star command | `*TIMER` | 1 | 699 |
| SYS call | `SDL_memcpy` | 4 | 4883, 4884, 4938, 4940 |
| SYS call | `WinExec` | 3 | 1995, 3454, 3468 |
| SYS call | `CloseClipboard` | 2 | 1690, 1715 |
| SYS call | `GetPaletteEntries` | 2 | 461, 4883 |
| SYS call | `GetProcAddress` | 2 | 4806, 4815 |
| SYS call | `GlobalLock` | 2 | 1684, 1708 |
| SYS call | `GlobalUnlock` | 2 | 1686, 1713 |
| SYS call | `LoadLibraryA` | 2 | 4805, 4814 |
| SYS call | `OpenClipboard` | 2 | 1687, 1705 |
| SYS call | `SDL_GetWindowFlags` | 2 | 1289, 1616 |
| SYS call | `SDL_SetWindowTitle` | 2 | 49, 3484 |
| SYS call | `SetPaletteEntries` | 2 | 478, 4940 |
| SYS call | `SetWindowText` | 2 | 41, 3482 |
| SYS call | `system` | 2 | 3470, 3472 |
| SYS call | `WideCharToMultiByte` | 2 | 1709, 1711 |
| SYS call | `(computed: FNfree)` | 1 | 4702 |
| SYS call | `(computed: FNmalloc)` | 1 | 4620 |
| SYS call | `DeleteObject` | 1 | 4936 |
| SYS call | `EmptyClipboard` | 1 | 1688 |
| SYS call | `emscripten_run_script_string` | 1 | 3474 |
| SYS call | `GetClipboardData` | 1 | 1706 |
| SYS call | `GetForegroundWindow` | 1 | 1288 |
| SYS call | `GlobalAlloc` | 1 | 1683 |
| SYS call | `IsClipboardFormatAvailable` | 1 | 3396 |
| SYS call | `IsZoomed` | 1 | 1614 |
| SYS call | `MultiByteToWideChar` | 1 | 1685 |
| SYS call | `QueryPerformanceCounter` | 1 | 42 |
| SYS call | `SDL_CaptureMouse` | 1 | 1270 |
| SYS call | `SDL_free` | 1 | 1720 |
| SYS call | `SDL_GetClipboardText` | 1 | 1717 |
| SYS call | `SDL_GetPerformanceCounter` | 1 | 50 |
| SYS call | `SDL_HasClipboardText` | 1 | 3398 |
| SYS call | `SDL_MaximizeWindow` | 1 | 166 |
| SYS call | `SDL_SetClipboardText` | 1 | 1692 |
| SYS call | `SDL_SetHint` | 1 | 60 |
| SYS call | `SelectObject` | 1 | 4939 |
| SYS call | `SendMessage` | 1 | 4941 |
| SYS call | `SetClipboardData` | 1 | 1689 |
| SYS call | `SetStretchBltMode` | 1 | 47 |
| SYS call | `ShellExecute` | 1 | 3464 |
| SYS call | `ShellExecuteA` | 1 | 1569 |
| SYS call | `ShowWindow` | 1 | 164 |
| SYS() query | `SDL_free` | 1 | 4810 |
| SYS() query | `SDL_malloc` | 1 | 4801 |
| system variable | `@vdu%` | 105 | 347, 456, 457, 696, 696, 713, 714, 898, 898, 900, 900, 906, 927, 983, 983, 994, 1002, 1002, 1036, 1060, 1265, 1265, 1623, 1624, 1829, 1830, 1841, 1896, 1906, 1949, 1968, 2012, 2087, 2155, 2230, 2281, 2298, 2311, 2343, 2353, 2552, 2584, 2714, 2769, 2780, 2782, 2784, 2785, 2789, 2790, 2828, 2829, 2848, 2848, 2859, 2859, 2864, 2877, 3017, 3019, 3019, 3032, 3084, 3722, 3725, 3728, 3740, 3745, 3748, 3779, 3780, 3857, 3857, 4097, 4103, 4110, 4116, 4279, 4281, 4285, 4309, 4323, 4325, 4348, 4350, 4413, 4414, 4485, 4485, 4487, 4512, 4526, 4739, 4739, 4742, 4745, 4746, 4753, 4753, 4758, 4820, 4822, 4822, 4824, 4824 |
| system variable | `@tmp$` | 33 | 64, 65, 349, 355, 363, 366, 472, 1175, 1550, 1552, 1663, 1986, 1990, 2163, 2409, 2471, 2688, 2697, 2730, 2862, 2887, 3015, 3190, 3202, 3274, 3286, 3293, 3619, 3710, 4740, 4752, 4953, 4958 |
| system variable | `@vdu{}` | 32 | 898, 898, 900, 900, 1007, 3722, 3722, 3722, 3722, 3794, 3794, 3830, 3830, 3831, 3831, 3869, 4419, 4419, 4438, 4882, 4882, 4884, 4884, 4885, 4885, 4936, 4936, 4937, 4938, 4938, 4939, 4939 |
| system variable | `@lib$` | 21 | 52, 53, 143, 144, 145, 146, 147, 148, 319, 1981, 1995, 2251, 2276, 2289, 2408, 3063, 3173, 3450, 3454, 3456, 3580 |
| system variable | `@hwnd%` | 15 | 41, 49, 164, 166, 1288, 1289, 1569, 1614, 1616, 1687, 1705, 3464, 3482, 3484, 4941 |
| system variable | `@platform%` | 10 | 54, 59, 152, 1566, 1718, 3397, 3452, 3466, 4621, 4821 |
| system variable | `@char{}` | 8 | 2653, 2657, 2673, 2683, 2692, 4882, 4882, 4902 |
| system variable | `@hpal%` | 8 | 461, 461, 478, 478, 4883, 4883, 4940, 4940 |
| system variable | `@memhdc%` | 7 | 47, 49, 1270, 1289, 3474, 3484, 4939 |
| system variable | `@size{}` | 7 | 2654, 2654, 2655, 2655, 2682, 2693, 2693 |
| system variable | `@dir$` | 6 | 312, 1214, 1216, 1998, 3725, 3728 |
| system variable | `@lparam%` | 5 | 700, 702, 704, 705, 4542 |
| system variable | `@msg%` | 3 | 702, 4541, 4542 |
| system variable | `@wparam%` | 3 | 702, 704, 4542 |
| system variable | `@usr$` | 2 | 140, 1594 |
| system variable | `@cmd$` | 1 | 117 |
| system variable | `@flags%` | 1 | 4881 |

## TouchIDE (examples/tools/touchide.bbc)

2439 physical lines, 62738 bytes, SHA-256 `f9b65fb3e93d5fb468de7a7ac5d872de9a1d39ffbce1dbdfd3fba1f74c065fa3`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 4 | 0 | 0 |  |
| wasm32-wasi/binary64 | 327 | 20 | 325 |  |

### Compiler refusals on native/native-bbcsdl: 4

| Group | Phase | Count |
|---|---|---:|
| system variable read | P20-C2 | 2 |
| CHAIN/RUN | P20-C5 | 2 |

#### system variable read (P20-C2): 2

| Key | Count | Positions | Example |
|---|---:|---|---|
| `@dir$` | 2 | 355:6, 355:25 | `$PTR(@dir$) = dir$ : !(^@dir$+4) = LEN(dir$)` |

#### CHAIN/RUN (P20-C5): 2

| Key | Count | Positions | Example |
|---|---:|---|---|
| `CHAIN` | 2 | 358:24, 928:20 | `CLOSE #0 : TRACE OFF : CHAIN dir$ + file$` |

### Compiler refusals on wasm32-wasi/binary64: 327

| Group | Phase | Count |
|---|---|---:|
| interpreter memory / raw layout | P20-C2 | 115 |
| language form: unsupported-system-variable | unassigned | 87 |
| file I/O | P20-C5 | 71 |
| language form: unsupported-sys-call | unassigned | 47 |
| EVAL | P20-C4 | 4 |
| CHAIN/RUN | P20-C5 | 2 |
| indirection operator | P20-C2 | 1 |

#### interpreter memory / raw layout (P20-C2): 115

| Key | Count | Positions | Example |
|---|---:|---|---|
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 90 | 353:31, 355:1, 355:22, 495:4, 495:20, 498:4, 498:16, 517:4, 517:20, 520:4, 520:16, 1178:30, 1189:42, 1206:4, 1207:4, 1213:4, 1213:16, 1260:6, 1267:6, 1271:6, 1275:21, 1290:4, 1291:4, 1296:4, 1296:16, 1636:13, 1643:4, 1643:39, 1644:4, 1645:9, 1646:33, 1647:33, 1657:4, 1658:4, 1659:4, 1713:6, 1726:7, 1727:6, 1749:6, 1771:9, 1776:6, 1790:6, 1800:4, 1802:7, 1803:6, 1813:9, 1841:6, 1873:6, 1874:6, 1874:34, 1887:4, 1887:24, 1898:6, 1899:6, 1899:34, 1920:41, 1922:41, 2382:28, 2383:28, 2384:28, 2385:28, 2386:28, 2387:28, 2388:28, 2389:28, 2390:28, 2392:9, 2392:32, 2393:28, 2394:28, 2395:28, 2396:28, 2397:28, 2398:28, 2399:28, 2400:28, 2401:28, 2426:13, sortlib:5:63, sortlib:7:1, sortlib:7:25, sortlib:9:6, sortlib:15:6, sortlib:25:1, sortlib:31:23, sortlib:32:14, sortlib:33:43, sortlib:33:69, stringlib:7:4, stringlib:7:18 | `FOR p%% = ^A% TO ^Z% STEP 4 : !p%% = 0 : NEXT` |
| `PTR() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 11 | 1642:11, 1642:26, 1710:7, 1770:7, 1870:7, 1878:20, 1879:19, 1885:7, 1895:7, stringlib:6:11, stringlib:6:22 | `FOR p%% = PTR(a$) + 3 TO PTR(a$) + LENa$ - 1` |
| `address-of ^ needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 6 | 353:11, 353:18, 492:7, 514:7, 1204:7, 1287:7 | `FOR p%% = ^A% TO ^Z% STEP 4 : !p%% = 0 : NEXT` |
| `@fn%() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 3 | sortlib:3:60, sortlib:11:30, sortlib:11:46 | `DEF FN_sortinit(D%, S%) IF (@platform% AND &F) >= 5 THEN = @fn%(14 - (D% <> 0))` |
| `PAGE and HIMEM need hosted memory profile 1; wasm32-wasi has no reserved native address range` | 2 | 356:1, 356:21 | `HIMEM = HIMEM + 4 : HIMEM = PAGE + &2000000` |
| `CALL needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 1 | 327:1 | `CALL Sort%%, type&(1), name$(1)` |
| `DIM of a memory block needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 1 | sortlib:6:5 | `DIM p%% 1000 + &FFF : p%% = (p%% + &FFF) AND -&1000 : csort%% = p%%` |
| `the inline assembler needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 1 | sortlib:7:14 | `]^P% = p%% : [OPT 0:nop:] : *HEX 32` |

#### language form: unsupported-system-variable (unassigned): 87

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 87 | 37:24, 37:35, 61:4, 61:56, 70:1, 71:1, 72:1, 129:1, 129:19, 224:21, 225:1, 232:1, 354:13, 354:24, 417:13, 418:13, 419:14, 420:14, 435:14, 436:14, 448:22, 449:22, 454:57, 455:57, 617:23, 714:21, 789:21, 845:1, 846:1, 892:21, 1126:19, 1126:48, 1127:34, 1127:44, 1128:48, 1145:25, 1145:60, 1146:48, 1147:25, 1147:60, 1148:36, 1152:29, 1152:52, 1470:20, 1471:20, 1472:20, 1473:20, 1475:14, 1485:14, 1523:23, 1526:64, 1565:14, 1570:14, 1978:5, 1979:5, 1982:5, 1983:5, 2016:7, 2019:5, 2020:5, 2023:5, 2024:5, 2037:33, 2038:1, 2056:1, 2057:1, 2083:7, 2087:5, 2088:5, 2091:7, 2092:7, 2118:33, 2119:1, 2141:1, 2142:1, 2174:7, 2179:5, 2180:5, 2183:7, 2184:7, 2206:33, 2207:1, 2229:1, 2230:1, 2264:7, 2266:1, 2270:3 | `VDU 23,23,1\|23,24,0\| : @ox% = 0 : @oy% = 0 : cd$ = @dir$ : dlevel% = 0` |

#### file I/O (P20-C5): 71

| Key | Count | Positions | Example |
|---|---:|---|---|
| `CLOSE` | 18 | 116:7, 250:1, 258:1, 315:1, 358:1, 394:1, 901:1, 912:1, 921:1, 966:1, 1021:1, 1064:1, 1079:1, 1087:1, 1244:1, 1688:1, 2306:1, 2328:1 | `IF F% CLOSE #F% ELSE SDcard$ = ""` |
| `OPENIN` | 9 | 290:6, 385:6, 910:6, 964:6, 1014:6, 1049:6, 1062:6, 1234:6, 2298:6 | `F% = OPENIN(@tmp$ + "dir.tmp.txt")` |
| `GET$#ch BY/TO` | 8 | 388:13, 388:21, 1238:10, 1238:18, 2302:6, 2318:6, 2323:6, 2323:14 | `file$(I%) = GET$#F% BY 3 + GET$#F% TO &D + CHR$&D` |
| `OPENOUT` | 8 | 115:6, 244:6, 252:6, 895:6, 916:6, 1074:6, 1686:6, 2313:34 | `F% = OPENOUT(SDcard$ + ".nul")` |
| `BPUT#G` | 6 | 1017:1, 1019:16, 1019:61, 1035:1, 1077:16, 1077:59 | `BPUT#G%,2 : PRINT #G%,file$,L%` |
| `EOF#F` | 6 | 294:44, 314:7, 387:11, 1237:11, 2301:11, 2316:11 | `IF LEFT$(a$,2)="  " OR LEFT$(a$,2)="* " OR EOF#F% IF a$<>STRING$(20," ") THEN` |
| `BPUT#F` | 3 | 900:1, 919:58, 1687:1 | `BPUT#F%, SUM(file$()) + CHR$0 + CHR$&FF + CHR$&FF;` |
| `INPUT` | 3 | 292:1, 1053:9, 1060:9 | `INPUT #F%,a$` |
| `PRINT` | 3 | 919:1, 1017:13, 1035:13 | `PRINT #F%,$(PTR(PROCinit)+1),$(PTR(PROCinit)+1+PTR#F%) : BPUT#F%,0` |
| `BPUT` | 2 | 2325:1, 2326:1 | `BPUT #F%, k$ + "=" + v$` |
| `PTR#F` | 2 | 2317:6, 2324:1 | `P% = PTR#F%` |
| `BGET#F` | 1 | 1052:6 | `CASE BGET#F% OF` |
| `EXT#F` | 1 | 1016:6 | `L% = EXT#F%` |
| `OPENUP` | 1 | 2313:6 | `F% = OPENUP(f$) : IF F% = 0 F% = OPENOUT(f$)` |

#### language form: unsupported-sys-call (unassigned): 47

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 47 | 9:4, 9:28, 13:1, 61:10, 108:1, 110:1, 1111:1, 1177:1, 1178:1, 1179:1, 1180:1, 1181:1, 1182:1, 1183:1, 1185:1, 1187:16, 1188:1, 1190:1, 1256:1, 1257:1, 1259:1, 1261:1, 1263:1, 1266:1, 1268:1, 1270:1, 1272:1, 1380:1, 1382:1, 2379:1, 2380:1, 2404:1, 2405:1, 2407:1, 2408:1, 2413:1, 2418:1, 2422:1, 2424:1, 2425:1, 2427:1, 2428:1, 2429:1, 2433:1, 2434:1, 2435:1, 2436:1 | `IF SYS("SDL_IsChromebook") SYS "SDL_IsChromebook" TO Chromebook%` |

#### EVAL (P20-C4): 4

| Key | Count | Positions | Example |
|---|---:|---|---|
| `EVAL` | 4 | 337:31, 1920:4, 1922:4, 2307:44 | `IF RIGHT$(file$) = "$" dir$ = EVAL(file$) : ENDPROC` |

#### CHAIN/RUN (P20-C5): 2

| Key | Count | Positions | Example |
|---|---:|---|---|
| `CHAIN` | 2 | 358:24, 928:20 | `CLOSE #0 : TRACE OFF : CHAIN dir$ + file$` |

#### indirection operator (P20-C2): 1

| Key | Count | Positions | Example |
|---|---:|---|---|
| `binary ?/! (assignment target)` | 1 | sortlib:7:24 | `]^P% = p%% : [OPT 0:nop:] : *HEX 32` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| EVAL | `EVAL` | 4 | 337, 1920, 1922, 2307 |
| event/error handler | `ON ERROR LOCAL` | 17 | 164, 226, 277, 302, 343, 425, 936, 947, 976, 994, 1003, 1054, 1452, 1965, 2017, 2084, 2175 |
| event/error handler | `ON ERROR` | 2 | 33, 928 |
| event/error handler | `ON CLOSE LOCAL` | 1 | 397 |
| event/error handler | `ON MOVE` | 1 | 32 |
| event/error handler | `ON SYS` | 1 | 31 |
| event/error handler | `ON TIME` | 1 | 125 |
| file I/O | `CLOSE` | 19 | 116, 250, 258, 315, 358, 394, 397, 901, 912, 921, 966, 1021, 1064, 1079, 1087, 1244, 1688, 2306, 2328 |
| file I/O | `PTR` | 16 | 355, 919, 919, 919, 1636, 1642, 1642, 1710, 1770, 1870, 1878, 1879, 1885, 1895, 2317, 2324 |
| file I/O | `BPUT` | 11 | 900, 919, 1017, 1019, 1019, 1035, 1077, 1077, 1687, 2325, 2326 |
| file I/O | `GET$#` | 11 | 388, 388, 1019, 1019, 1077, 1077, 1238, 1238, 2302, 2318, 2323 |
| file I/O | `OPENIN` | 9 | 290, 385, 910, 964, 1014, 1049, 1062, 1234, 2298 |
| file I/O | `OPENOUT` | 8 | 115, 244, 252, 895, 916, 1074, 1686, 2313 |
| file I/O | `EOF` | 6 | 294, 314, 387, 1237, 2301, 2316 |
| file I/O | `INPUT#` | 3 | 292, 1053, 1060 |
| file I/O | `PRINT#` | 3 | 919, 1017, 1035 |
| file I/O | `BGET` | 1 | 1052 |
| file I/O | `EXT` | 1 | 1016 |
| file I/O | `OPENUP` | 1 | 2313 |
| indirection/address | `binary !` | 70 | 224, 417, 418, 419, 420, 435, 436, 448, 448, 449, 449, 454, 455, 495, 495, 495, 495, 498, 498, 517, 517, 517, 517, 520, 520, 714, 789, 892, 1206, 1206, 1207, 1207, 1213, 1213, 1290, 1290, 1291, 1291, 1296, 1296, 1470, 1471, 1472, 1473, 1475, 1485, 1565, 1570, 1978, 1979, 1982, 1983, 2016, 2019, 2020, 2023, 2024, 2037, 2083, 2087, 2088, 2091, 2092, 2118, 2174, 2179, 2180, 2183, 2184, 2206 |
| indirection/address | `unary !` | 25 | 353, 355, 1189, 1636, 1922, 2392, 2392, 2393, 2393, 2394, 2394, 2395, 2395, 2396, 2396, 2397, 2397, 2398, 2398, 2399, 2399, 2400, 2400, 2401, 2401 |
| indirection/address | `unary ] (64-bit)` | 19 | 1920, 2382, 2382, 2383, 2383, 2384, 2384, 2385, 2385, 2386, 2386, 2387, 2387, 2388, 2388, 2389, 2389, 2390, 2390 |
| indirection/address | `unary ?` | 17 | 1643, 1643, 1644, 1726, 1727, 1800, 1802, 1803, 1813, 1813, 1873, 1874, 1874, 1887, 1898, 1899, 1899 |
| indirection/address | `binary ?` | 16 | 1645, 1646, 1647, 1657, 1658, 1659, 1713, 1749, 1771, 1771, 1776, 1790, 1813, 1813, 1841, 1887 |
| indirection/address | `unary $` | 11 | 355, 919, 919, 1178, 1260, 1267, 1271, 1275, 1920, 1922, 2426 |
| indirection/address | `^ address-of` | 7 | 353, 353, 355, 492, 514, 1204, 1287 |
| INSTALL | `sortlib` | 1 | 34 |
| INSTALL | `stringlib` | 1 | 35 |
| interpreter memory | `HIMEM` | 3 | 356, 356, 356 |
| interpreter memory | `PAGE` | 1 | 356 |
| native call | `CALL` | 1 | 327 |
| OSCLI | `FONT` | 10 | 155, 223, 231, 649, 713, 717, 788, 888, 891, 2349 |
| OSCLI | `DELETE` | 6 | 949, 996, 2010, 2077, 2168, 2256 |
| OSCLI | `CD` | 4 | 303, 304, 344, 1004 |
| OSCLI | `DISPLAY` | 4 | 2009, 2076, 2167, 2255 |
| OSCLI | `GSAVE` | 4 | 1984, 2025, 2093, 2185 |
| OSCLI | `DEL` | 2 | 880, 1245 |
| OSCLI | `MKDIR` | 2 | 937, 1055 |
| OSCLI | `OSK` | 2 | 14, 14 |
| OSCLI | `REFRESH` | 2 | 33, 929 |
| OSCLI | `RMDIR` | 2 | 950, 1005 |
| OSCLI | `(computed)` | 1 | 279 |
| OSCLI | `KEY1` | 1 | 38 |
| OSCLI | `RENAME` | 1 | 977 |
| OSCLI | `SPOOL` | 1 | 278 |
| OSCLI | `UNLOCK` | 1 | 995 |
| PRIVATE | `PRIVATE` | 2 | 1861, 2338 |
| program launch | `CHAIN` | 2 | 358, 928 |
| QUIT | `QUIT` | 2 | 397, 398 |
| star command | `*REFRESH` | 12 | 29, 433, 830, 870, 871, 1483, 1556, 1579, 1580, 2058, 2143, 2231 |
| star command | `*ESC` | 6 | 6, 165, 167, 227, 229, 357 |
| star command | `*STEREO` | 4 | 66, 67, 68, 69 |
| star command | `*VOICE` | 4 | 62, 63, 64, 65 |
| star command | `*LOWERCASE` | 2 | 1907, 1932 |
| star command | `*SYS` | 2 | 24, 354 |
| star command | `*FLOAT` | 1 | 26 |
| star command | `*FX` | 1 | 129 |
| star command | `*HEX` | 1 | 25 |
| star command | `*OSK` | 1 | 2333 |
| star command | `*SPOOL` | 1 | 281 |
| star command | `*TEMPO` | 1 | 28 |
| star command | `*TIMER` | 1 | 27 |
| SYS call | ``DeleteLocalRef` (pointer variable)` | 6 | 2428, 2429, 2433, 2434, 2435, 2436 |
| SYS call | `SDL_free` | 3 | 1187, 1268, 1272 |
| SYS call | ``CallObjectMethod` (pointer variable)` | 2 | 2413, 2424 |
| SYS call | ``GetMethodID` (pointer variable)` | 2 | 2405, 2408 |
| SYS call | `CloseClipboard` | 2 | 1183, 1263 |
| SYS call | `GlobalLock` | 2 | 1178, 1259 |
| SYS call | `GlobalUnlock` | 2 | 1179, 1261 |
| SYS call | `OpenClipboard` | 2 | 1180, 1256 |
| SYS call | `SDL_GetClipboardText` | 2 | 1266, 1270 |
| SYS call | `SDL_SetWindowFullscreen` | 2 | 110, 1111 |
| SYS call | ``FindClass` (pointer variable)` | 1 | 2407 |
| SYS call | ``GetArrayLength` (pointer variable)` | 1 | 2418 |
| SYS call | ``GetObjectArrayElement` (pointer variable)` | 1 | 2422 |
| SYS call | ``GetObjectClass` (pointer variable)` | 1 | 2404 |
| SYS call | ``GetStringUTFChars` (pointer variable)` | 1 | 2425 |
| SYS call | ``ReleaseStringUTFChars` (pointer variable)` | 1 | 2427 |
| SYS call | `EmptyClipboard` | 1 | 1181 |
| SYS call | `GetClipboardData` | 1 | 1257 |
| SYS call | `GlobalAlloc` | 1 | 1177 |
| SYS call | `IsClipboardFormatAvailable` | 1 | 1380 |
| SYS call | `SDL_AndroidGetActivity` | 1 | 2380 |
| SYS call | `SDL_AndroidGetJNIEnv` | 1 | 2379 |
| SYS call | `SDL_CloseAudioDevice` | 1 | 61 |
| SYS call | `SDL_GetWindowFlags` | 1 | 108 |
| SYS call | `SDL_HasClipboardText` | 1 | 1382 |
| SYS call | `SDL_IsChromebook` | 1 | 9 |
| SYS call | `SDL_malloc` | 1 | 1188 |
| SYS call | `SDL_memcpy` | 1 | 1190 |
| SYS call | `SDL_PushEvent` | 1 | 13 |
| SYS call | `SDL_SetClipboardText` | 1 | 1185 |
| SYS call | `SetClipboardData` | 1 | 1182 |
| SYS() query | `SDL_IsChromebook` | 1 | 9 |
| system variable | `@vdu%` | 46 | 224, 417, 418, 419, 420, 435, 436, 448, 448, 449, 449, 454, 455, 714, 789, 892, 1470, 1471, 1472, 1473, 1475, 1485, 1565, 1570, 1978, 1979, 1982, 1983, 2016, 2019, 2020, 2023, 2024, 2037, 2083, 2087, 2088, 2091, 2092, 2118, 2174, 2179, 2180, 2183, 2184, 2206 |
| system variable | `@vdu{}` | 40 | 129, 129, 225, 232, 845, 845, 846, 846, 2016, 2016, 2016, 2016, 2038, 2056, 2056, 2057, 2057, 2083, 2083, 2083, 2083, 2119, 2141, 2141, 2142, 2142, 2174, 2174, 2174, 2174, 2207, 2229, 2229, 2230, 2230, 2264, 2264, 2264, 2266, 2270 |
| system variable | `@tmp$` | 22 | 183, 244, 252, 278, 290, 880, 1049, 1234, 1245, 1686, 1984, 2009, 2010, 2025, 2076, 2077, 2093, 2167, 2168, 2185, 2255, 2256 |
| system variable | `@platform%` | 21 | 10, 10, 47, 50, 107, 107, 109, 112, 196, 196, 1110, 1110, 1184, 1189, 1264, 1265, 1381, 1919, 2333, 2333, 2381 |
| system variable | `@size{}` | 13 | 1126, 1126, 1127, 1127, 1128, 1145, 1145, 1146, 1147, 1147, 1148, 1152, 1152 |
| system variable | `@lib$` | 9 | 34, 35, 58, 60, 158, 158, 928, 2369, 2370 |
| system variable | `@hwnd%` | 5 | 108, 110, 1111, 1180, 1256 |
| system variable | `@char{}` | 4 | 617, 617, 1523, 1526 |
| system variable | `@memhdc%` | 4 | 61, 108, 110, 1111 |
| system variable | `@dir$` | 3 | 37, 355, 355 |
| system variable | `@hwo%` | 3 | 61, 61, 61 |
| system variable | `@ox%` | 2 | 37, 354 |
| system variable | `@oy%` | 2 | 37, 354 |
| system variable | `@%` | 1 | 354 |
| system variable | `@msg%` | 1 | 32 |
| system variable | `@panx%` | 1 | 70 |
| system variable | `@pany%` | 1 | 71 |
| system variable | `@usr$` | 1 | 42 |
| system variable | `@wparam%` | 1 | 31 |
| system variable | `@zoom%` | 1 | 72 |
| TRACE | `TRACE` | 1 | 358 |

## fnusing (lib/fnusing.bbc)

54 physical lines, 1470 bytes, SHA-256 `d5409626453ff2eed5c4492eb3afcb90a97fcb09e21aadcd39090679d3ccb85a`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 0 | 0 | 0 |  |
| wasm32-wasi/binary64 | 8 | 0 | 8 |  |

### Compiler refusals on native/native-bbcsdl: 0

| Group | Phase | Count |
|---|---|---:|

### Compiler refusals on wasm32-wasi/binary64: 8

| Group | Phase | Count |
|---|---|---:|
| interpreter memory / raw layout | P20-C2 | 8 |

#### interpreter memory / raw layout (P20-C2): 8

| Key | Count | Positions | Example |
|---|---:|---|---|
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 4 | 43:4, 43:18, 50:4, 50:18 | `IF ?p%% >= 65 IF ?p%% <= 90 ?p%% += 32` |
| `PTR() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 4 | 42:11, 42:22, 49:11, 49:22 | `FOR p%% = PTR(a$) TO PTR(a$)+LENa$-1` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| file I/O | `PTR` | 4 | 42, 42, 49, 49 |
| indirection/address | `unary ?` | 4 | 43, 43, 50, 50 |
| indirection/address | `binary ?` | 2 | 43, 50 |
| system variable | `@%` | 3 | 4, 26, 26 |

## stringlib (lib/stringlib.bbc)

141 physical lines, 2921 bytes, SHA-256 `346bba8dea9d3c37052d93439de29c6f4c61c500d4b058b19e731750824e8300`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 1 | 0 | 0 |  |
| wasm32-wasi/binary64 | 11 | 0 | 11 |  |

### Compiler refusals on native/native-bbcsdl: 1

| Group | Phase | Count |
|---|---|---:|
| language form: reentrant-slice | unassigned | 1 |

#### language form: reentrant-slice (unassigned): 1

| Key | Count | Positions | Example |
|---|---:|---|---|
| `slice RHS functions that can bind or modify string storage are outside the compiled subset` | 1 | 23:19 | `MID$(A$,S%+1,1) = FN_upper(MID$(A$,S%+1,1))` |

### Compiler refusals on wasm32-wasi/binary64: 11

| Group | Phase | Count |
|---|---|---:|
| interpreter memory / raw layout | P20-C2 | 11 |

#### interpreter memory / raw layout (P20-C2): 11

| Key | Count | Positions | Example |
|---|---:|---|---|
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 7 | 7:4, 7:18, 15:4, 15:18, 30:21, 104:4, 127:1 | `IF ?p%% >= 65 IF ?p%% <= 90 ?p%% += 32` |
| `PTR() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 4 | 6:11, 6:22, 14:11, 14:22 | `FOR p%% = PTR(a$) TO PTR(a$)+LENa$-1` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| file I/O | `PTR` | 4 | 6, 6, 14, 14 |
| indirection/address | `unary ?` | 5 | 7, 7, 15, 15, 30 |
| indirection/address | `binary ?` | 2 | 7, 15 |
| indirection/address | `unary !` | 2 | 104, 127 |

## sortlib (lib/sortlib.bbc)

111 physical lines, 5308 bytes, SHA-256 `e45ca1d66650025559ad24be27d1f4191d4bdaff4bfe51ae4a67a8fccb7bb7e5`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 0 | 0 | 0 |  |
| wasm32-wasi/binary64 | 16 | 0 | 16 |  |

### Compiler refusals on native/native-bbcsdl: 0

| Group | Phase | Count |
|---|---|---:|

### Compiler refusals on wasm32-wasi/binary64: 16

| Group | Phase | Count |
|---|---|---:|
| interpreter memory / raw layout | P20-C2 | 15 |
| indirection operator | P20-C2 | 1 |

#### interpreter memory / raw layout (P20-C2): 15

| Key | Count | Positions | Example |
|---|---:|---|---|
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 10 | 5:63, 7:1, 7:25, 9:6, 15:6, 25:1, 31:23, 32:14, 33:43, 33:69 | `LOCAL P%, Q%, p%%, a$, sort%%, csort%%, patch%, patch&, x64%, ?419` |
| `@fn%() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 3 | 3:60, 11:30, 11:46 | `DEF FN_sortinit(D%, S%) IF (@platform% AND &F) >= 5 THEN = @fn%(14 - (D% <> 0))` |
| `DIM of a memory block needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 1 | 6:5 | `DIM p%% 1000 + &FFF : p%% = (p%% + &FFF) AND -&1000 : csort%% = p%%` |
| `the inline assembler needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 1 | 7:14 | `]^P% = p%% : [OPT 0:nop:] : *HEX 32` |

#### indirection operator (P20-C2): 1

| Key | Count | Positions | Example |
|---|---:|---|---|
| `binary ?/! (assignment target)` | 1 | 7:24 | `]^P% = p%% : [OPT 0:nop:] : *HEX 32` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| EVAL | `EVAL` | 1 | 25 |
| indirection/address | `binary !` | 4 | 9, 15, 33, 33 |
| indirection/address | `unary ?` | 2 | 5, 25 |
| indirection/address | `unary ] (64-bit)` | 2 | 7, 7 |
| indirection/address | `[ assembler` | 1 | 7 |
| indirection/address | `binary ?` | 1 | 32 |
| indirection/address | `unary !` | 1 | 31 |
| interpreter memory | `PAGE` | 1 | 31 |
| memory DIM | `DIM var size` | 1 | 6 |
| star command | `*HEX` | 1 | 7 |
| system variable | `@platform%` | 5 | 3, 8, 31, 33, 34 |
| system variable | `@fn%` | 3 | 3, 11, 11 |

## dlglib (lib/dlglib.bbc)

1845 physical lines, 54729 bytes, SHA-256 `75a24ca57533dd10f571501cb4f5bed5d5f19ca4d132eb294923ab1fda40d4f3`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 0 | 0 | 0 |  |
| wasm32-wasi/binary64 | 283 | 0 | 283 |  |

### Compiler refusals on native/native-bbcsdl: 0

| Group | Phase | Count |
|---|---|---:|

### Compiler refusals on wasm32-wasi/binary64: 283

| Group | Phase | Count |
|---|---|---:|
| interpreter memory / raw layout | P20-C2 | 151 |
| language form: unsupported-system-variable | unassigned | 115 |
| language form: unsupported-sys-call | unassigned | 17 |

#### interpreter memory / raw layout (P20-C2): 151

| Key | Count | Positions | Example |
|---|---:|---|---|
| `indirect PROC/FN call needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 51 | 130:4, 142:4, 189:6, 190:18, 191:39, 205:6, 206:39, 225:6, 236:6, 243:6, 269:6, 271:6, 273:39, 292:6, 300:6, 306:24, 368:4, 371:4, 372:4, 374:4, 604:4, 609:4, 789:6, 790:6, 904:17, 905:17, 933:4, 975:17, 976:17, 995:4, 996:33, 1007:4, 1008:33, 1020:4, 1068:17, 1069:17, 1087:4, 1200:43, 1257:4, 1290:4, 1306:4, 1324:4, 1616:17, 1633:4, 1651:4, 1656:4, 1788:17, 1825:16, 1826:16, 1835:4, 1836:4 | `IF FN(ctl.handler%%)(dlg.x%,dlg.y%,f%%,DLG_GAINFOCUS,0,0)` |
| `PAGE and HIMEM need hosted memory profile 1; wasm32-wasi has no reserved native address range` | 49 | 76:7, 84:22, 154:22, 346:22, 359:22, 391:22, 402:22, 410:22, 419:22, 427:22, 440:22, 453:22, 461:22, 462:22, 471:22, 472:22, 485:22, 486:21, 501:22, 502:21, 551:21, 570:21, 583:21, 592:21, 600:22, 606:28, 618:22, 627:22, 634:22, 641:22, 648:22, 655:22, 662:22, 669:22, 674:28, 684:22, 733:22, 867:22, 943:22, 1030:22, 1097:22, 1136:22, 1586:22, 1672:21, 1683:21, 1693:21, 1707:21, 1721:21, 1735:22 | `= d%%-PAGE+!340` |
| `address-of ^ needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 18 | 394:20, 487:20, 503:20, 552:20, 571:20, 694:17, 744:16, 878:16, 954:16, 1040:16, 1107:16, 1149:16, 1596:16, 1709:20, 1723:20, 1745:16, 1756:16, 1769:16 | `IF ctl.handler%% = ^FN_textbox@dlg() IF NOT ctl.focus% ctl.caret% = LEN(t$)` |
| `DIM of a memory block needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 12 | 34:5, 683:5, 732:5, 866:5, 942:5, 1029:5, 1096:5, 1135:5, 1585:5, 1734:5, 1748:5, 1757:5 | `DIM d%% DIM(dlg{}) + 2 : d%% = (d%% + 3) AND -4` |
| `PTR() assignment needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 11 | 488:1, 505:42, 507:1, 507:19, 536:1, 537:1, 554:1, 573:1, 1161:20, 1162:18, 1571:35 | `PTR(col%()) = lb.cols%% : DIM col%(N%-1) : col%() = 0 : lb.cols%% = PTR(col%())` |
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 5 | 1403:6, 1409:34, 1410:6, 1420:29, 1801:33 | `a$ = $$T%` |
| `PTR() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 4 | 488:69, 510:29, 510:53, 539:12 | `PTR(col%()) = lb.cols%% : DIM col%(N%-1) : col%() = 0 : lb.cols%% = PTR(col%())` |
| `a structure used as a value needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 1 | 1160:18 | `PROC_setptr(sb{},lb{}+lb.sb{})` |

#### language form: unsupported-system-variable (unassigned): 115

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 115 | 39:13, 40:42, 74:19, 87:34, 88:34, 92:7, 102:69, 146:12, 146:26, 253:29, 254:7, 256:7, 316:7, 329:34, 329:58, 558:48, 559:24, 892:48, 892:60, 893:45, 893:57, 894:24, 897:16, 897:39, 899:8, 899:20, 901:8, 901:19, 907:18, 908:17, 908:46, 909:18, 909:46, 919:16, 919:39, 921:8, 921:20, 923:8, 923:19, 929:50, 929:62, 930:50, 930:62, 968:33, 968:54, 968:63, 969:28, 969:49, 969:58, 970:24, 973:23, 973:44, 973:53, 978:18, 979:17, 979:46, 980:18, 980:46, 987:23, 987:44, 987:53, 1016:35, 1016:56, 1016:65, 1017:35, 1017:56, 1017:65, 1064:30, 1120:33, 1120:59, 1122:28, 1123:50, 1124:18, 1142:30, 1176:30, 1177:48, 1178:24, 1181:43, 1182:21, 1184:30, 1184:77, 1189:35, 1190:37, 1195:10, 1196:11, 1203:23, 1242:31, 1242:81, 1246:41, 1246:82, 1247:32, 1247:59, 1249:38, 1272:58, 1283:27, 1286:27, 1288:31, 1288:81, 1301:19, 1303:31, 1303:81, 1314:62, 1352:7, 1352:29, 1360:10, 1369:1, 1370:1, 1387:7, 1389:1, 1393:7, 1711:48, 1712:24, 1727:49, 1763:30, 1772:41 | `dlg.scale = @char.y% / 4` |

#### language form: unsupported-sys-call (unassigned): 17

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 17 | 95:22, 95:63, 1399:1, 1400:1, 1402:1, 1404:1, 1406:1, 1408:1, 1411:1, 1419:1, 1420:1, 1421:1, 1422:1, 1423:1, 1424:1, 1425:1, 1427:1 | `IF INKEY(-256) = &57 SYS "QueryPerformanceCounter", ^f%% ELSE SYS "SDL_GetPerformanceCount` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| event/error handler | `ON ERROR LOCAL` | 3 | 156, 708, 1058 |
| event/error handler | `ON MOUSE LOCAL` | 1 | 90 |
| file I/O | `PTR` | 15 | 488, 488, 505, 507, 507, 510, 510, 536, 537, 539, 554, 573, 1161, 1162, 1571 |
| indirection/address | `unary !` | 51 | 76, 84, 154, 346, 359, 391, 402, 410, 419, 427, 440, 453, 461, 462, 471, 472, 485, 486, 501, 502, 551, 570, 583, 592, 600, 606, 618, 627, 634, 641, 648, 655, 662, 669, 674, 684, 733, 867, 943, 1030, 1097, 1136, 1409, 1586, 1672, 1683, 1693, 1707, 1721, 1735, 1801 |
| indirection/address | `^ address-of` | 23 | 95, 191, 206, 273, 306, 394, 487, 503, 552, 571, 694, 744, 878, 954, 1040, 1107, 1149, 1596, 1709, 1723, 1745, 1756, 1769 |
| indirection/address | `binary !` | 11 | 40, 87, 88, 146, 146, 253, 254, 254, 329, 329, 1370 |
| indirection/address | `unary $` | 3 | 1403, 1410, 1420 |
| interpreter memory | `PAGE` | 49 | 76, 84, 154, 346, 359, 391, 402, 410, 419, 427, 440, 453, 461, 462, 471, 472, 485, 486, 501, 502, 551, 570, 583, 592, 600, 606, 618, 627, 634, 641, 648, 655, 662, 669, 674, 684, 733, 867, 943, 1030, 1097, 1136, 1586, 1672, 1683, 1693, 1707, 1721, 1735 |
| memory DIM | `DIM var size` | 12 | 34, 683, 732, 866, 942, 1029, 1096, 1135, 1585, 1734, 1748, 1757 |
| name with @ suffix | `@dlg` | 44 | 394, 487, 503, 552, 571, 694, 698, 744, 748, 756, 763, 770, 783, 785, 793, 802, 821, 831, 848, 878, 882, 954, 958, 1040, 1044, 1107, 1111, 1149, 1153, 1337, 1344, 1374, 1596, 1602, 1709, 1723, 1745, 1756, 1769, 1771, 1787, 1797, 1829, 1841 |
| OSCLI | `DISPLAY` | 6 | 319, 336, 349, 709, 1059, 1794 |
| OSCLI | `GSAVE` | 4 | 97, 317, 334, 1803 |
| OSCLI | `DEL` | 2 | 338, 350 |
| OSCLI | `REFRESH` | 1 | 156 |
| PRIVATE | `PRIVATE` | 7 | 153, 479, 505, 535, 1154, 1575, 1773 |
| star command | `*REFRESH` | 15 | 126, 138, 188, 204, 224, 235, 242, 267, 291, 299, 305, 309, 324, 337, 383 |
| star command | `*OSK` | 1 | 767 |
| SYS call | `CloseClipboard` | 2 | 1406, 1425 |
| SYS call | `GlobalLock` | 2 | 1402, 1420 |
| SYS call | `GlobalUnlock` | 2 | 1404, 1421 |
| SYS call | `OpenClipboard` | 2 | 1399, 1422 |
| SYS call | `EmptyClipboard` | 1 | 1423 |
| SYS call | `GetClipboardData` | 1 | 1400 |
| SYS call | `GlobalAlloc` | 1 | 1419 |
| SYS call | `QueryPerformanceCounter` | 1 | 95 |
| SYS call | `SDL_free` | 1 | 1411 |
| SYS call | `SDL_GetClipboardText` | 1 | 1408 |
| SYS call | `SDL_GetPerformanceCounter` | 1 | 95 |
| SYS call | `SDL_SetClipboardText` | 1 | 1427 |
| SYS call | `SetClipboardData` | 1 | 1424 |
| system variable | `@char{}` | 105 | 39, 74, 88, 92, 102, 256, 316, 558, 559, 892, 892, 893, 893, 894, 897, 897, 899, 899, 901, 901, 907, 908, 908, 909, 909, 919, 919, 921, 921, 923, 923, 929, 929, 930, 930, 968, 968, 968, 969, 969, 969, 970, 973, 973, 973, 978, 979, 979, 980, 980, 987, 987, 987, 1016, 1016, 1016, 1017, 1017, 1017, 1064, 1120, 1120, 1122, 1123, 1124, 1142, 1142, 1176, 1176, 1177, 1178, 1181, 1182, 1184, 1184, 1189, 1190, 1195, 1196, 1203, 1242, 1242, 1246, 1246, 1247, 1247, 1249, 1272, 1283, 1286, 1288, 1288, 1301, 1303, 1303, 1314, 1352, 1352, 1360, 1711, 1712, 1727, 1763, 1763, 1772 |
| system variable | `@vdu%` | 11 | 40, 87, 88, 146, 146, 253, 254, 254, 329, 329, 1370 |
| system variable | `@vdu{}` | 7 | 1369, 1370, 1387, 1387, 1387, 1389, 1393 |
| system variable | `@tmp$` | 5 | 96, 317, 336, 338, 1801 |
| system variable | `@hwnd%` | 2 | 1399, 1422 |
| system variable | `@ox%` | 2 | 87, 253 |
| system variable | `@oy%` | 2 | 88, 254 |
| system variable | `@platform%` | 2 | 767, 1409 |
| system variable | `@lparam%` | 1 | 90 |
| system variable | `@msg%` | 1 | 90 |
| system variable | `@wparam%` | 1 | 90 |

## script (lib/script.bbc)

120 physical lines, 4319 bytes, SHA-256 `ce2643c6a46c03421dfe4e5e0e420632dbf250ae4c159e20760a28ccc3b407c8`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 0 | 0 | 0 |  |
| wasm32-wasi/binary64 | 62 | 0 | 62 |  |

### Compiler refusals on native/native-bbcsdl: 0

| Group | Phase | Count |
|---|---|---:|

### Compiler refusals on wasm32-wasi/binary64: 62

| Group | Phase | Count |
|---|---|---:|
| language form: unsupported-sys-call | unassigned | 29 |
| language form: unsupported-system-variable | unassigned | 19 |
| interpreter memory / raw layout | P20-C2 | 14 |

#### language form: unsupported-sys-call (unassigned): 29

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 29 | 14:22, 17:4, 18:1, 19:1, 29:1, 31:1, 33:1, 36:1, 38:1, 40:1, 42:1, 44:1, 49:1, 52:1, 54:1, 55:1, 63:1, 64:1, 65:1, 89:1, 91:1, 93:1, 94:1, 95:1, 96:1, 102:1, 103:1, 105:1, 106:1 | `PRIVATE B% : IF B%=0 SYS "SDL_ComposeCustomBlendMode",8,4,1,1,2,1,@memhdc% TO B%` |

#### language form: unsupported-system-variable (unassigned): 19

| Key | Count | Positions | Example |
|---|---:|---|---|
| `SYS needs the native SDL provider; wasm32-wasi has no SYS provider` | 19 | 24:4, 25:6, 25:23, 26:4, 27:6, 47:6, 47:23, 48:4, 57:6, 59:43, 61:43, 70:18, 70:41, 71:18, 71:49, 72:18, 72:36, 73:18, 73:36 | `IF @vdu.m.c& AND &10 THEN` |

#### interpreter memory / raw layout (P20-C2): 14

| Key | Count | Positions | Example |
|---|---:|---|---|
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 11 | 51:32, 53:32, 56:7, 56:20, 58:10, 59:10, 60:10, 61:10, 90:32, 92:32, 117:4 | `IF @platform% AND &40 ELSE s%%=!^s%%` |
| `PTR() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 3 | 116:9, 116:20, 119:7 | `FOR p%%=PTR(a$) TO PTR(a$)+LENa$-1` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| file I/O | `PTR` | 3 | 116, 116, 119 |
| indirection/address | `^ address-of` | 14 | 25, 25, 47, 47, 55, 55, 102, 102, 103, 103, 105, 105, 106, 106 |
| indirection/address | `unary !` | 10 | 51, 53, 56, 56, 58, 59, 60, 61, 90, 92 |
| indirection/address | `binary ?` | 4 | 26, 27, 48, 49 |
| indirection/address | `binary !` | 3 | 26, 48, 49 |
| indirection/address | `unary ?` | 1 | 117 |
| name with @ suffix | `@script` | 11 | 67, 68, 99, 103, 105, 106, 111, 111, 112, 112, 114 |
| PRIVATE | `PRIVATE` | 1 | 14 |
| SYS call | `TTF_RenderUTF8_Shaded` | 9 | 31, 33, 36, 38, 40, 42, 44, 49, 89 |
| SYS call | `TTF_SizeUTF8` | 4 | 102, 103, 105, 106 |
| SYS call | `SDL_CreateTextureFromSurface` | 2 | 52, 91 |
| SYS call | `SDL_DestroyTexture` | 2 | 65, 96 |
| SYS call | `SDL_FreeSurface` | 2 | 54, 93 |
| SYS call | `SDL_RenderCopy` | 2 | 64, 95 |
| SYS call | `SDL_SetTextureBlendMode` | 2 | 63, 94 |
| SYS call | `SDL_ComposeCustomBlendMode` | 1 | 14 |
| SYS call | `SDL_QueryTexture` | 1 | 55 |
| SYS call | `TTF_RenderUTF8_Blended` | 1 | 29 |
| SYS call | `TTF_SetFontDirection` | 1 | 19 |
| SYS call | `TTF_SetFontScriptName` | 1 | 18 |
| SYS() query | `TTF_SetFontDirection` | 1 | 17 |
| system variable | `@vdu{}` | 30 | 18, 19, 24, 25, 25, 29, 31, 33, 36, 38, 40, 42, 44, 47, 47, 49, 57, 70, 70, 71, 71, 72, 72, 73, 73, 89, 102, 103, 105, 106 |
| system variable | `@memhdc%` | 10 | 14, 52, 55, 63, 64, 65, 91, 94, 95, 96 |
| system variable | `@platform%` | 4 | 51, 53, 90, 92 |
| system variable | `@vdu%` | 4 | 26, 27, 48, 49 |
| system variable | `@hpal%` | 3 | 26, 48, 49 |
| system variable | `@char{}` | 2 | 59, 61 |

## utf8lib (lib/utf8lib.bbc)

131 physical lines, 3072 bytes, SHA-256 `a7fe99d7e704997d3453556ff5a2cb0ce1e77716b8f02aca1d8d767f1a020431`.

### Routes

| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |
|---|---:|---:|---:|---|
| native/native-bbcsdl | 0 | 0 | 0 |  |
| wasm32-wasi/binary64 | 7 | 0 | 7 |  |

### Compiler refusals on native/native-bbcsdl: 0

| Group | Phase | Count |
|---|---|---:|

### Compiler refusals on wasm32-wasi/binary64: 7

| Group | Phase | Count |
|---|---|---:|
| interpreter memory / raw layout | P20-C2 | 7 |

#### interpreter memory / raw layout (P20-C2): 7

| Key | Count | Positions | Example |
|---|---:|---|---|
| `PTR() needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 5 | 22:9, 22:20, 30:9, 30:20, 33:7 | `FOR p%%=PTR(a$) TO PTR(a$)+LENa$-1` |
| `indirection needs hosted memory profile 1; wasm32-wasi has no reserved native address range` | 2 | 23:4, 31:4 | `IF ?p%% AND &C0 EOR &80 N%+=1` |

### Lexical occurrences (all, independent of the compiler)

| Category | Key | Count | Lines |
|---|---|---:|---|
| file I/O | `PTR` | 5 | 22, 22, 30, 30, 33 |
| indirection/address | `unary ?` | 2 | 23, 31 |

