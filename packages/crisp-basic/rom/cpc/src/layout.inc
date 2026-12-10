; SPDX-License-Identifier: BSD-3-Clause
; CrispBASIC CPC: addresses shared by ROM 0 (interpreter, src/cpc.s) and
; ROM 1 (OS layer and assembler, src/os.s).

; Documented firmware jumpblock entries
KM_WAIT_CHAR    = 0xBB06
KM_READ_CHAR    = 0xBB09
KM_TEST_KEY     = 0xBB1E
KM_FLUSH        = 0xBD3D
TXT_OUTPUT      = 0xBB5A
TXT_WR_CHAR     = 0xBB5D
TXT_WIN_ENABLE  = 0xBB66
TXT_GET_WINDOW  = 0xBB69
TXT_CLEAR_WIN   = 0xBB6C
TXT_SET_CURSOR  = 0xBB75
TXT_GET_CURSOR  = 0xBB78
TXT_CUR_ENABLE  = 0xBB7B
TXT_CUR_DISABLE = 0xBB7E
TXT_SET_PEN     = 0xBB90
TXT_SET_PAPER   = 0xBB96
TXT_GET_PAPER   = 0xBB99
GRA_MOVE_ABS    = 0xBBC0
GRA_SET_PEN     = 0xBBDE
GRA_PLOT_ABS    = 0xBBEA
GRA_TEST_ABS    = 0xBBF0
GRA_LINE_ABS    = 0xBBF6
SCR_SET_MODE    = 0xBC0E
SCR_SET_INK     = 0xBC32
SCR_SET_BORDER  = 0xBC38
SOUND_QUEUE     = 0xBCAA
SOUND_AMPL_ENV  = 0xBCBC
SOUND_TONE_ENV  = 0xBCBF
KL_TIME_PLEASE  = 0xBD0D

CR              = 13
LF              = 10
ESC             = 0x1B
ESC_TOKEN       = 0xFC          ; KM READ/WAIT CHAR result for the ESC key
ESC_KEY         = 66            ; key number of ESC (column 8, line 2)

; RAM above HIMEM (&B500..&B7FF; the firmware's RAM starts at &B800)
HIMEM_TOP       = 0xB500
CAT_BUF         = 0xB500        ; *CAT listing from the host (256 bytes)
EXT             = 0xB600        ; ROM 0 -> ROM 1 call gate (src/cpc.s), 64 bytes
EXT_PROBE       = 0xB619        ; A = first byte of ROM 1
EXT_RERR        = 0xB629        ; raise error A with the message at HL (RAM)
CB_BASE         = 0xB640        ; ROM 1 -> ROM 0 callbacks of the assembler
VDU_RAM         = 0xB700        ; VDU driver state (64 bytes, src/os.s)
SCRAP           = 0xB740        ; OSWORD parameter block (32 bytes)
ERRBUF          = 0xB760        ; message of an error raised by ROM 1 (32 bytes)
esc_flag        = 0xB780        ; bit 7 set: ESCape pending
trap_cnt        = 0xB781
time_base       = 0xB784        ; firmware tick count at TIME = 0
host_blk        = 0xB790        ; host request: op, status, name, addr, len, result
snd_blk         = 0xB7A0        ; SOUND QUEUE block (9 bytes)
env_blk         = 0xB7AA        ; envelope block (16 bytes)
; &B7C0..&B7FF is left free (the test harness puts its input stub there)

; ROM 1 entry points (a jump table at &C000)
R1_ASSEM        = 0xC000        ; the inline assembler (BBCZ80 ASSEM)
R1_INIT         = 0xC003
R1_WRCH         = 0xC006        ; every character the interpreter prints
R1_RDCH         = 0xC009
R1_LINE         = 0xC00C
R1_BYTE         = 0xC00F
R1_WORD         = 0xC012
R1_CLI          = 0xC015
R1_LOAD         = 0xC018
R1_SAVE         = 0xC01B
R1_CHAN         = 0xC01E
R1_OSVEC        = 0xC021        ; CALL/USR &FFxx: IY = address
