/* SPDX-License-Identifier: BSD-3-Clause */
/* Test-only Musashi configuration. The runner always selects CPU_TYPE_68000. */
#ifndef CRISPBASIC_M68000_ORACLE_CONFIG_H
#define CRISPBASIC_M68000_ORACLE_CONFIG_H
#define OPT_OFF 0
#define OPT_ON 1
#define OPT_SPECIFY_HANDLER 2
#define M68K_OPT_OFF OPT_OFF
#define M68K_OPT_ON OPT_ON
#define M68K_OPT_SPECIFY_HANDLER OPT_SPECIFY_HANDLER
#define M68K_COMPILE_FOR_MAME OPT_OFF
#define M68K_EMULATE_010 OPT_ON
#define M68K_EMULATE_EC020 OPT_ON
#define M68K_EMULATE_020 OPT_ON
#define M68K_EMULATE_030 OPT_ON
#define M68K_EMULATE_040 OPT_ON
#define M68K_SEPARATE_READS OPT_OFF
#define M68K_SIMULATE_PD_WRITES OPT_OFF
#define M68K_EMULATE_INT_ACK OPT_OFF
#define M68K_EMULATE_BKPT_ACK OPT_OFF
#define M68K_EMULATE_TRACE OPT_OFF
#define M68K_EMULATE_RESET OPT_OFF
#define M68K_CMPILD_HAS_CALLBACK OPT_OFF
#define M68K_RTE_HAS_CALLBACK OPT_OFF
#define M68K_TAS_HAS_CALLBACK OPT_OFF
#define M68K_ILLG_HAS_CALLBACK OPT_OFF
#define M68K_TRAP_HAS_CALLBACK OPT_OFF
#define M68K_EMULATE_FC OPT_OFF
#define M68K_MONITOR_PC OPT_OFF
#define M68K_INSTRUCTION_HOOK OPT_SPECIFY_HANDLER
#define M68K_INSTRUCTION_CALLBACK(pc) cpu_instr_callback(pc)
#define M68K_EMULATE_PREFETCH OPT_OFF
#define M68K_EMULATE_ADDRESS_ERROR OPT_ON
#define M68K_LOG_ENABLE OPT_OFF
#define M68K_LOG_1010_1111 OPT_OFF
#define M68K_EMULATE_PMMU OPT_OFF
#define M68K_USE_64_BIT OPT_ON
extern void cpu_instr_callback(int pc);
#define m68k_read_memory_8(A) cpu_read_byte(A)
#define m68k_read_memory_16(A) cpu_read_word(A)
#define m68k_read_memory_32(A) cpu_read_long(A)
#define m68k_read_disassembler_16(A) cpu_read_word_dasm(A)
#define m68k_read_disassembler_32(A) cpu_read_long_dasm(A)
#define m68k_write_memory_8(A,V) cpu_write_byte(A,V)
#define m68k_write_memory_16(A,V) cpu_write_word(A,V)
#define m68k_write_memory_32(A,V) cpu_write_long(A,V)
#endif
