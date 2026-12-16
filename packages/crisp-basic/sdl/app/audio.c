/* SPDX-License-Identifier: BSD-3-Clause AND Zlib
 * CrispBASIC owned SDL audio queues, synthesis and device adapter.
 *
 * The BBC sound tables, note/envelope/synthesis and callback rules adapt
 * BBCSDL bbcmos.c and bbcsdl.c at commit
 * 6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f (R. T. Russell, 2017-2026).
 * This is an altered implementation: owned state replaces interpreter globals;
 * queues never block the display thread; scalar arithmetic defines x64 sample
 * semantics; invalid levels are refused and closing discards queued PCM.
 * New ownership/device glue is BSD-3-Clause; see the CrispBASIC LICENSE.
 * The original BBCSDL license for the adapted algorithms follows:
 *
 * Copyright (c) 2021, Richard T. Russell, http://www.rtrussell.co.uk/
 *
 * This software is provided 'as-is', without any express or implied
 * warranty.  In no event will the authors be held liable for any damages
 * arising from the use of this software.
 *
 * Permission is granted to anyone to use this software for any purpose,
 * including commercial applications, and to alter it and redistribute it
 * freely, subject to the following restrictions:
 *
 * 1. The origin of this software must not be misrepresented; you must not
 *    claim that you wrote the original software.  If you use this software
 *    in a product, an acknowledgment in the product documentation would be
 *    appreciated but is not required.
 *
 * 2. Altered source versions must be plainly marked as such, and must not be
 *    misrepresented as being the original software.
 *
 * 3. This notice may not be removed or altered from any source distribution.
 */
#include "audio.h"
#include <SDL.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static const uint16_t noises[8] = {
	0x8050,
	0x8300,
	0x8180,
	0x8300,
	0x8018,
	0x8018,
	0x8018,
	0x8018} ;

// Table of SOUND pitches for 44.100 kHz sampling frequency):
static const uint16_t freqs[256] = {
	0,	// 0 = silence
	745,	// 1 = 62.63 Hz
	755,	// 2 = 63.54 Hz
	766,	// 3 = 64.47 Hz
	778,	// 4 = 65.41 Hz
	789,	// 5 = 66.36 Hz
	800,	// 6 = 67.32 Hz
	812,	// 7 = 68.30 Hz
	824,	// 8 = 69.30 Hz
	836,	// 9 = 70.30 Hz
	848,	// 10 = 71.33 Hz
	860,	// 11 = 72.36 Hz
	873,	// 12 = 73.42 Hz
	886,	// 13 = 74.48 Hz
	898,	// 14 = 75.57 Hz
	911,	// 15 = 76.67 Hz
	925,	// 16 = 77.78 Hz
	938,	// 17 = 78.91 Hz
	952,	// 18 = 80.06 Hz
	966,	// 19 = 81.23 Hz
	980,	// 20 = 82.41 Hz
	994,	// 21 = 83.61 Hz
	1008,	// 22 = 84.82 Hz
	1023,	// 23 = 86.06 Hz
	1038,	// 24 = 87.31 Hz
	1053,	// 25 = 88.58 Hz
	1068,	// 26 = 89.87 Hz
	1084,	// 27 = 91.17 Hz
	1100,	// 28 = 92.50 Hz
	1116,	// 29 = 93.84 Hz
	1132,	// 30 = 95.21 Hz
	1148,	// 31 = 96.59 Hz
	1165,	// 32 = 98.00 Hz
	1182,	// 33 = 99.42 Hz
	1199,	// 34 = 100.87 Hz
	1217,	// 35 = 102.34 Hz
	1234,	// 36 = 103.83 Hz
	1252,	// 37 = 105.34 Hz
	1271,	// 38 = 106.87 Hz
	1289,	// 39 = 108.42 Hz
	1308,	// 40 = 110.00 Hz
	1327,	// 41 = 111.60 Hz
	1346,	// 42 = 113.22 Hz
	1366,	// 43 = 114.87 Hz
	1386,	// 44 = 116.54 Hz
	1406,	// 45 = 118.24 Hz
	1426,	// 46 = 119.96 Hz
	1447,	// 47 = 121.70 Hz
	1468,	// 48 = 123.47 Hz
	1489,	// 49 = 125.27 Hz
	1511,	// 50 = 127.09 Hz
	1533,	// 51 = 128.94 Hz
	1555,	// 52 = 130.81 Hz
	1578,	// 53 = 132.72 Hz
	1601,	// 54 = 134.65 Hz
	1624,	// 55 = 136.60 Hz
	1648,	// 56 = 138.59 Hz
	1672,	// 57 = 140.61 Hz
	1696,	// 58 = 142.65 Hz
	1721,	// 59 = 144.73 Hz
	1746,	// 60 = 146.83 Hz
	1771,	// 61 = 148.97 Hz
	1797,	// 62 = 151.13 Hz
	1823,	// 63 = 153.33 Hz
	1849,	// 64 = 155.56 Hz
	1876,	// 65 = 157.83 Hz
	1904,	// 66 = 160.12 Hz
	1931,	// 67 = 162.45 Hz
	1959,	// 68 = 164.81 Hz
	1988,	// 69 = 167.21 Hz
	2017,	// 70 = 169.64 Hz
	2046,	// 71 = 172.11 Hz
	2076,	// 72 = 174.61 Hz
	2106,	// 73 = 177.15 Hz
	2137,	// 74 = 179.73 Hz
	2168,	// 75 = 182.34 Hz
	2199,	// 76 = 185.00 Hz
	2231,	// 77 = 187.69 Hz
	2264,	// 78 = 190.42 Hz
	2297,	// 79 = 193.19 Hz
	2330,	// 80 = 196.00 Hz
	2364,	// 81 = 198.85 Hz
	2398,	// 82 = 201.74 Hz
	2433,	// 83 = 204.68 Hz
	2469,	// 84 = 207.65 Hz
	2505,	// 85 = 210.67 Hz
	2541,	// 86 = 213.74 Hz
	2578,	// 87 = 216.85 Hz
	2615,	// 88 = 220.00 Hz
	2654,	// 89 = 223.20 Hz
	2692,	// 90 = 226.45 Hz
	2731,	// 91 = 229.74 Hz
	2771,	// 92 = 233.08 Hz
	2811,	// 93 = 236.47 Hz
	2852,	// 94 = 239.91 Hz
	2894,	// 95 = 243.40 Hz
	2936,	// 96 = 246.94 Hz
	2978,	// 97 = 250.53 Hz
	3022,	// 98 = 254.18 Hz
	3066,	// 99 = 257.87 Hz
	3110,	// 100 = 261.63 Hz
	3156,	// 101 = 265.43 Hz
	3202,	// 102 = 269.29 Hz
	3248,	// 103 = 273.21 Hz
	3295,	// 104 = 277.18 Hz
	3343,	// 105 = 281.21 Hz
	3392,	// 106 = 285.30 Hz
	3441,	// 107 = 289.45 Hz
	3491,	// 108 = 293.66 Hz
	3542,	// 109 = 297.94 Hz
	3594,	// 110 = 302.27 Hz
	3646,	// 111 = 306.67 Hz
	3699,	// 112 = 311.13 Hz
	3753,	// 113 = 315.65 Hz
	3807,	// 114 = 320.24 Hz
	3863,	// 115 = 324.90 Hz
	3919,	// 116 = 329.63 Hz
	3976,	// 117 = 334.42 Hz
	4034,	// 118 = 339.29 Hz
	4092,	// 119 = 344.22 Hz
	4152,	// 120 = 349.23 Hz
	4212,	// 121 = 354.31 Hz
	4273,	// 122 = 359.46 Hz
	4336,	// 123 = 364.69 Hz
	4399,	// 124 = 369.99 Hz
	4463,	// 125 = 375.38 Hz
	4528,	// 126 = 380.84 Hz
	4593,	// 127 = 386.38 Hz
	4660,	// 128 = 392.00 Hz
	4728,	// 129 = 397.70 Hz
	4797,	// 130 = 403.48 Hz
	4867,	// 131 = 409.35 Hz
	4937,	// 132 = 415.30 Hz
	5009,	// 133 = 421.35 Hz
	5082,	// 134 = 427.47 Hz
	5156,	// 135 = 433.69 Hz
	5231,	// 136 = 440.00 Hz
	5307,	// 137 = 446.40 Hz
	5384,	// 138 = 452.89 Hz
	5463,	// 139 = 459.48 Hz
	5542,	// 140 = 466.16 Hz
	5623,	// 141 = 472.94 Hz
	5704,	// 142 = 479.82 Hz
	5787,	// 143 = 486.80 Hz
	5872,	// 144 = 493.88 Hz
	5957,	// 145 = 501.07 Hz
	6044,	// 146 = 508.36 Hz
	6132,	// 147 = 515.75 Hz
	6221,	// 148 = 523.25 Hz
	6311,	// 149 = 530.86 Hz
	6403,	// 150 = 538.58 Hz
	6496,	// 151 = 546.42 Hz
	6591,	// 152 = 554.37 Hz
	6686,	// 153 = 562.43 Hz
	6784,	// 154 = 570.61 Hz
	6882,	// 155 = 578.91 Hz
	6983,	// 156 = 587.33 Hz
	7084,	// 157 = 595.87 Hz
	7187,	// 158 = 604.54 Hz
	7292,	// 159 = 613.33 Hz
	7398,	// 160 = 622.25 Hz
	7505,	// 161 = 631.30 Hz
	7615,	// 162 = 640.49 Hz
	7725,	// 163 = 649.80 Hz
	7838,	// 164 = 659.26 Hz
	7952,	// 165 = 668.84 Hz
	8067,	// 166 = 678.57 Hz
	8185,	// 167 = 688.44 Hz
	8304,	// 168 = 698.46 Hz
	8424,	// 169 = 708.62 Hz
	8547,	// 170 = 718.92 Hz
	8671,	// 171 = 729.38 Hz
	8797,	// 172 = 739.99 Hz
	8925,	// 173 = 750.75 Hz
	9055,	// 174 = 761.67 Hz
	9187,	// 175 = 772.75 Hz
	9321,	// 176 = 783.99 Hz
	9456,	// 177 = 795.39 Hz
	9594,	// 178 = 806.96 Hz
	9733,	// 179 = 818.70 Hz
	9875,	// 180 = 830.61 Hz
	10018,	// 181 = 842.69 Hz
	10164,	// 182 = 854.95 Hz
	10312,	// 183 = 867.38 Hz
	10462,	// 184 = 880.00 Hz
	10614,	// 185 = 892.80 Hz
	10769,	// 186 = 905.79 Hz
	10925,	// 187 = 918.96 Hz
	11084,	// 188 = 932.33 Hz
	11245,	// 189 = 945.89 Hz
	11409,	// 190 = 959.65 Hz
	11575,	// 191 = 973.61 Hz
	11743,	// 192 = 987.77 Hz
	11914,	// 193 = 1002.13 Hz
	12087,	// 194 = 1016.71 Hz
	12263,	// 195 = 1031.50 Hz
	12441,	// 196 = 1046.50 Hz
	12622,	// 197 = 1061.72 Hz
	12806,	// 198 = 1077.17 Hz
	12992,	// 199 = 1092.83 Hz
	13181,	// 200 = 1108.73 Hz
	13373,	// 201 = 1124.86 Hz
	13568,	// 202 = 1141.22 Hz
	13765,	// 203 = 1157.82 Hz
	13965,	// 204 = 1174.66 Hz
	14168,	// 205 = 1191.74 Hz
	14374,	// 206 = 1209.08 Hz
	14583,	// 207 = 1226.67 Hz
	14795,	// 208 = 1244.51 Hz
	15011,	// 209 = 1262.61 Hz
	15229,	// 210 = 1280.97 Hz
	15451,	// 211 = 1299.61 Hz
	15675,	// 212 = 1318.51 Hz
	15903,	// 213 = 1337.69 Hz
	16135,	// 214 = 1357.15 Hz
	16369,	// 215 = 1376.89 Hz
	16607,	// 216 = 1396.91 Hz
	16849,	// 217 = 1417.23 Hz
	17094,	// 218 = 1437.85 Hz
	17343,	// 219 = 1458.76 Hz
	17595,	// 220 = 1479.98 Hz
	17851,	// 221 = 1501.50 Hz
	18110,	// 222 = 1523.34 Hz
	18374,	// 223 = 1545.50 Hz
	18641,	// 224 = 1567.98 Hz
	18912,	// 225 = 1590.79 Hz
	19187,	// 226 = 1613.93 Hz
	19466,	// 227 = 1637.40 Hz
	19750,	// 228 = 1661.22 Hz
	20037,	// 229 = 1685.38 Hz
	20328,	// 230 = 1709.90 Hz
	20624,	// 231 = 1734.77 Hz
	20924,	// 232 = 1760.00 Hz
	21228,	// 233 = 1785.60 Hz
	21537,	// 234 = 1811.57 Hz
	21850,	// 235 = 1837.92 Hz
	22168,	// 236 = 1864.66 Hz
	22491,	// 237 = 1891.78 Hz
	22818,	// 238 = 1919.29 Hz
	23150,	// 239 = 1947.21 Hz
	23486,	// 240 = 1975.53 Hz
	23828,	// 241 = 2004.27 Hz
	24175,	// 242 = 2033.42 Hz
	24526,	// 243 = 2063.00 Hz
	24883,	// 244 = 2093.00 Hz
	25245,	// 245 = 2123.45 Hz
	25612,	// 246 = 2154.33 Hz
	25985,	// 247 = 2185.67 Hz
	26363,	// 248 = 2217.46 Hz
	26746,	// 249 = 2249.71 Hz
	27135,	// 250 = 2282.44 Hz
	27530,	// 251 = 2315.64 Hz
	27930,	// 252 = 2349.32 Hz
	28336,	// 253 = 2383.49 Hz
	28749,	// 254 = 2418.16 Hz
	29167	// 255 = 2453.33 Hz
} ;

// Logarithmic amplitude table:
static const int16_t ampl[128] = {
	0x0000, 0x0368, 0x0381, 0x039B, 0x03B6, 0x03D2, 0x03EF, 0x040C,
	0x042A, 0x044A, 0x046A, 0x048B, 0x04AD, 0x04D0, 0x04F3, 0x0518,
	0x053F, 0x0566, 0x058E, 0x05B8, 0x05E2, 0x060E, 0x063C, 0x066A,
	0x069A, 0x06CC, 0x06FE, 0x0733, 0x0768, 0x07A0, 0x07D9, 0x0813,
	0x0850, 0x088E, 0x08CE, 0x0910, 0x0953, 0x0999, 0x09E1, 0x0A2B,
	0x0A77, 0x0AC5, 0x0B16, 0x0B68, 0x0BBE, 0x0C15, 0x0C70, 0x0CCD,
	0x0D2C, 0x0D8F, 0x0DF4, 0x0E5D, 0x0EC8, 0x0F36, 0x0FA8, 0x101D,
	0x1096, 0x1112, 0x1191, 0x1214, 0x129C, 0x1327, 0x13B6, 0x1449,
	0x14E1, 0x157D, 0x161E, 0x16C3, 0x176D, 0x181C, 0x18D0, 0x198A,
	0x1A49, 0x1B0D, 0x1BD7, 0x1CA8, 0x1D7E, 0x1E5A, 0x1F3D, 0x2027,
	0x2117, 0x220E, 0x230D, 0x2413, 0x2521, 0x2636, 0x2754, 0x287A,
	0x29A8, 0x2AE0, 0x2C20, 0x2D6A, 0x2EBE, 0x301B, 0x3183, 0x32F5,
	0x3472, 0x35FA, 0x378D, 0x392C, 0x3AD8, 0x3C90, 0x3E54, 0x4026,
	0x4206, 0x43F3, 0x45EF, 0x47FA, 0x4A14, 0x4C3E, 0x4E78, 0x50C3,
	0x531E, 0x558C, 0x580B, 0x5A9D, 0x5D43, 0x5FFC, 0x62C9, 0x65AC,
	0x68A4, 0x6BB2, 0x6ED7, 0x7214, 0x7568, 0x78D6, 0x7C5D, 0x7FFF} ;

// Table of mask bytes for channel synchronisation:
static const uint8_t syncs[256] = {
	0xff,	// 00000000B
	0xff,	// 00000001B
	0xff,	// 00000010B
	0xff,	// 00000011B
	0xff,	// 00000100B
	0xfa,	// 00000101B
	0xff,	// 00000110B
	0xff,	// 00000111B
	0xff,	// 00001000B
	0xff,	// 00001001B
	0xff,	// 00001010B
	0xff,	// 00001011B
	0xff,	// 00001100B
	0xff,	// 00001101B
	0xff,	// 00001110B
	0xff,	// 00001111B
	0xff,	// 00010000B
	0xee,	// 00010001B
	0xff,	// 00010010B
	0xff,	// 00010011B
	0xeb,	// 00010100B
	0xea,	// 00010101B
	0xeb,	// 00010110B
	0xeb,	// 00010111B
	0xff,	// 00011000B
	0xee,	// 00011001B
	0xff,	// 00011010B
	0xff,	// 00011011B
	0xff,	// 00011100B
	0xee,	// 00011101B
	0xff,	// 00011110B
	0xff,	// 00011111B
	0xff,	// 00100000B
	0xff,	// 00100001B
	0xff,	// 00100010B
	0xff,	// 00100011B
	0xff,	// 00100100B
	0xfa,	// 00100101B
	0xff,	// 00100110B
	0xff,	// 00100111B
	0xff,	// 00101000B
	0xff,	// 00101001B
	0xea,	// 00101010B
	0xff,	// 00101011B
	0xff,	// 00101100B
	0xff,	// 00101101B
	0xff,	// 00101110B
	0xff,	// 00101111B
	0xff,	// 00110000B
	0xff,	// 00110001B
	0xff,	// 00110010B
	0xff,	// 00110011B
	0xff,	// 00110100B
	0xfa,	// 00110101B
	0xff,	// 00110110B
	0xff,	// 00110111B
	0xff,	// 00111000B
	0xff,	// 00111001B
	0xff,	// 00111010B
	0xff,	// 00111011B
	0xff,	// 00111100B
	0xff,	// 00111101B
	0xff,	// 00111110B
	0xff,	// 00111111B
	0xff,	// 01000000B
	0xbe,	// 01000001B
	0xff,	// 01000010B
	0xff,	// 01000011B
	0xbb,	// 01000100B
	0xba,	// 01000101B
	0xbb,	// 01000110B
	0xbb,	// 01000111B
	0xff,	// 01001000B
	0xbe,	// 01001001B
	0xff,	// 01001010B
	0xff,	// 01001011B
	0xff,	// 01001100B
	0xbe,	// 01001101B
	0xff,	// 01001110B
	0xff,	// 01001111B
	0xaf,	// 01010000B
	0xae,	// 01010001B
	0xaf,	// 01010010B
	0xaf,	// 01010011B
	0xab,	// 01010100B
	0xaa,	// 01010101B
	0xab,	// 01010110B
	0xab,	// 01010111B
	0xaf,	// 01011000B
	0xae,	// 01011001B
	0xaf,	// 01011010B
	0xaf,	// 01011011B
	0xaf,	// 01011100B
	0xae,	// 01011101B
	0xaf,	// 01011110B
	0xaf,	// 01011111B
	0xff,	// 01100000B
	0xbe,	// 01100001B
	0xff,	// 01100010B
	0xff,	// 01100011B
	0xbb,	// 01100100B
	0xba,	// 01100101B
	0xbb,	// 01100110B
	0xbb,	// 01100111B
	0xff,	// 01101000B
	0xbe,	// 01101001B
	0xea,	// 01101010B
	0xff,	// 01101011B
	0xff,	// 01101100B
	0xbe,	// 01101101B
	0xff,	// 01101110B
	0xff,	// 01101111B
	0xff,	// 01110000B
	0xbe,	// 01110001B
	0xff,	// 01110010B
	0xff,	// 01110011B
	0xbb,	// 01110100B
	0xba,	// 01110101B
	0xbb,	// 01110110B
	0xbb,	// 01110111B
	0xff,	// 01111000B
	0xbe,	// 01111001B
	0xff,	// 01111010B
	0xff,	// 01111011B
	0xff,	// 01111100B
	0xbe,	// 01111101B
	0xff,	// 01111110B
	0xff,	// 01111111B
	0xff,	// 10000000B
	0xff,	// 10000001B
	0xff,	// 10000010B
	0xff,	// 10000011B
	0xff,	// 10000100B
	0xfa,	// 10000101B
	0xff,	// 10000110B
	0xff,	// 10000111B
	0xff,	// 10001000B
	0xff,	// 10001001B
	0xba,	// 10001010B
	0xff,	// 10001011B
	0xff,	// 10001100B
	0xff,	// 10001101B
	0xff,	// 10001110B
	0xff,	// 10001111B
	0xff,	// 10010000B
	0xee,	// 10010001B
	0xff,	// 10010010B
	0xff,	// 10010011B
	0xeb,	// 10010100B
	0xea,	// 10010101B
	0xeb,	// 10010110B
	0xeb,	// 10010111B
	0xff,	// 10011000B
	0xee,	// 10011001B
	0xba,	// 10011010B
	0xff,	// 10011011B
	0xff,	// 10011100B
	0xee,	// 10011101B
	0xff,	// 10011110B
	0xff,	// 10011111B
	0xff,	// 10100000B
	0xff,	// 10100001B
	0xae,	// 10100010B
	0xff,	// 10100011B
	0xff,	// 10100100B
	0xfa,	// 10100101B
	0xae,	// 10100110B
	0xff,	// 10100111B
	0xab,	// 10101000B
	0xab,	// 10101001B
	0xaa,	// 10101010B
	0xab,	// 10101011B
	0xff,	// 10101100B
	0xff,	// 10101101B
	0xae,	// 10101110B
	0xff,	// 10101111B
	0xff,	// 10110000B
	0xff,	// 10110001B
	0xff,	// 10110010B
	0xff,	// 10110011B
	0xff,	// 10110100B
	0xfa,	// 10110101B
	0xff,	// 10110110B
	0xff,	// 10110111B
	0xff,	// 10111000B
	0xff,	// 10111001B
	0xba,	// 10111010B
	0xff,	// 10111011B
	0xff,	// 10111100B
	0xff,	// 10111101B
	0xff,	// 10111110B
	0xff,	// 10111111B
	0xff,	// 11000000B
	0xff,	// 11000001B
	0xff,	// 11000010B
	0xff,	// 11000011B
	0xff,	// 11000100B
	0xfa,	// 11000101B
	0xff,	// 11000110B
	0xff,	// 11000111B
	0xff,	// 11001000B
	0xff,	// 11001001B
	0xff,	// 11001010B
	0xff,	// 11001011B
	0xff,	// 11001100B
	0xff,	// 11001101B
	0xff,	// 11001110B
	0xff,	// 11001111B
	0xff,	// 11010000B
	0xee,	// 11010001B
	0xff,	// 11010010B
	0xff,	// 11010011B
	0xeb,	// 11010100B
	0xea,	// 11010101B
	0xeb,	// 11010110B
	0xeb,	// 11010111B
	0xff,	// 11011000B
	0xee,	// 11011001B
	0xff,	// 11011010B
	0xff,	// 11011011B
	0xff,	// 11011100B
	0xee,	// 11011101B
	0xff,	// 11011110B
	0xff,	// 11011111B
	0xff,	// 11100000B
	0xff,	// 11100001B
	0xff,	// 11100010B
	0xff,	// 11100011B
	0xff,	// 11100100B
	0xfa,	// 11100101B
	0xff,	// 11100110B
	0xff,	// 11100111B
	0xff,	// 11101000B
	0xff,	// 11101001B
	0xea,	// 11101010B
	0xff,	// 11101011B
	0xff,	// 11101100B
	0xff,	// 11101101B
	0xff,	// 11101110B
	0xff,	// 11101111B
	0xff,	// 11110000B
	0xff,	// 11110001B
	0xff,	// 11110010B
	0xff,	// 11110011B
	0xff,	// 11110100B
	0xfa,	// 11110101B
	0xff,	// 11110110B
	0xff,	// 11110111B
	0xff,	// 11111000B
	0xff,	// 11111001B
	0xff,	// 11111010B
	0xff,	// 11111011B
	0xff,	// 11111100B
	0xff,	// 11111101B
	0xff,	// 11111110B
	0xaa	// 11111111B
} ;

// Sound waveform harmonics:
static const float harms[8][9] = {
// Waveform 0 (square):
{
	0.5,
	0.0,
	0.166667,	// 1/3
	0.0,
	0.100000,	// 1/5
	0.0,
	0.071429,	// 1/7
	0.0,
	0.055556	// 1/9
},
// Waveform 1 (triangular):
{
	0.8,
	0.0,
	-0.0888889,	// 1/9
	0.0,
	0.0320000,	// 1/25
	0.0,
	-0.0163265,	// 1/49
	0.0,
	0.0098765	// 1/81
},
// Waveform 2:
{
	0.6,
	0.1,		// 1/5
	0.0,
	0.1,		// 1/5
	0.2,		// 2/5
	0.0,
	0.0,
	0.0,
	0.0
},
// Waveform 3:
{
	0.5,
	-0.5,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0
},
// Waveform 4 (sine):
{
	1.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0
},
// Waveform 5:
{
	0.500,
	0.250,		// 1/2
	0.0,
	0.125,		// 1/4
	0.0,
	0.0,
	0.0,
	0.0,
	0.0
},
// Waveform 6:
{
	0.270,
	0.225,		// 5/6
	0.180,		// 4/6
	0.135,		// 3/6
	0.090,		// 2/6
	0.045,		// 1/6
	0.0,
	0.0,
	0.0
},
// Waveform 7:
{
	0.520,
	0.260,		// 1/2
	0.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0,
	0.0
}} ;

enum { SOUNDQE = 4, SOUNDQL = 5 * SOUNDQE, DEFAULT_TEMPO = 0x45 };

struct cb_sdl_audio {
    SDL_AudioDeviceID device;
    int offline, initialized, running, removed;
    uint8_t sndqr[4], sndqw[4], soundq[4 * SOUNDQL];
    int8_t eenvel[4], envels[16 * 16];
    uint8_t escale[4], epsect[4], easect[4], epitch[4], elevel[4], ecount[4];
    uint32_t sacc[4];
    uint16_t noise;
    int16_t waves[8 * 8192];
    uint8_t surplus[CB_SDL_AUDIO_BLOCK_BYTES];
    size_t surplus_offset, leftover;
    char error[256];
};

/* Explicit two's-complement byte narrowing retains the qualified x64
 * interpreter's behavior without implementation-defined signed conversion. */
static int8_t signed_byte(int32_t value) {
    uint8_t byte = (uint8_t)(uint32_t)value;
    return (int8_t)(byte < 128 ? (int)byte : (int)byte - 256);
}

static int audio_error(struct cb_sdl_audio *audio, const char *message) {
    if (audio) snprintf(audio->error, sizeof audio->error, "%s", message);
    return CB_SDL_AUDIO_ERROR;
}

static int device_error(struct cb_sdl_audio *audio, const char *operation) {
    snprintf(audio->error, sizeof audio->error, "%s: %s", operation, SDL_GetError());
    return CB_SDL_AUDIO_ERROR;
}

/* Returns the high signed half of a 16x16 product, exactly matching the
 * pinned Linux x64 _mm_mulhi_epi16. Division is corrected toward minus
 * infinity; no right shift of a negative value or negative left shift. */
static int32_t multiply_high(int16_t left, int16_t right) {
    int32_t product = (int32_t)left * (int32_t)right;
    return product >= 0 ? product / 65536 : -((-product + 65535) / 65536);
}

static uint8_t note(struct cb_sdl_audio *audio, uint8_t mask) {
    int ch;
    for (ch = 0; ch < 4; ++ch) {
        uint8_t read;
        while (!(mask & 1u) && (read = audio->sndqr[ch]) != audio->sndqw[ch]) {
            int index = ch * SOUNDQL + read;
            uint8_t duration = audio->soundq[index];
            uint8_t pitch = audio->soundq[index + 1];
            int8_t amplitude = signed_byte(audio->soundq[index + 2]);
            uint8_t hs = audio->soundq[index + 3];
            if (!(mask & 2u) && (hs & 3u)) {
                mask |= hs & 3u;
                break;
            }
            audio->soundq[index + 3] = 0x10;
            if (!(hs & 0xF0)) {
                audio->eenvel[ch] = amplitude;
                audio->epitch[ch] = pitch;
                audio->easect[ch] = audio->epsect[ch] = audio->ecount[ch] = 0;
                audio->escale[ch] = 1;
            }
            if (!duration) {
                audio->easect[ch] = 3;
                if (amplitude <= 0) {
                    audio->epitch[ch] = 0;
                    if (ch == 0) audio->eenvel[ch] = 0;
                }
                read = (uint8_t)(read + SOUNDQE);
                if (read >= SOUNDQL) read = 0;
                audio->sndqr[ch] = read;
                mask &= 0xFD;
            } else {
                if (duration != 255) audio->soundq[index] = (uint8_t)(duration - 1);
                break;
            }
        }
        mask = (uint8_t)((mask >> 2) | (mask << 6));
    }
    return mask;
}

/* One 100 Hz envelope tick and exactly 441 stereo frames. The first provider
 * deliberately fixes tempo, voices and mix to the pinned startup values.
 * Those controls are not present in the direct host request ABI. */
static void tone(struct cb_sdl_audio *audio, uint8_t **output) {
    int ch, sample;
    uint32_t increment[4];
    int16_t mix[4];
    uint8_t taps;
    uint8_t *pcm = *output;
    for (ch = 0; ch < 4; ++ch) {
        int8_t amplitude = audio->eenvel[ch];
        if (amplitude < 0) {
            audio->elevel[ch] = (uint8_t)(-(int)amplitude * 8);
        } else if (!amplitude) {
            if (!ch) audio->elevel[ch] = 0;
            else audio->epitch[ch] = 0;
        } else if (--audio->escale[ch] == 0) {
            const int8_t *env = audio->envels + ((amplitude & 15) * 16);
            uint8_t scale = (uint8_t)env[0] & 0x7F;
            uint8_t section = audio->easect[ch];
            audio->escale[ch] = scale ? scale : 1;
            if (section < 4) {
                int8_t step = env[section + 7];
                int8_t target = env[section + 11];
                int8_t level = signed_byte((int32_t)audio->elevel[ch] + step);
                if (level <= 0 && step > 0) level = 127;
                if (level < 0 && step < 0) level = 0;
                audio->elevel[ch] = (uint8_t)level;
                if ((step < 0 && level <= target) || (step > 0 && level >= target)) {
                    if (++section < 3) {
                        audio->elevel[ch] = (uint8_t)target;
                        audio->easect[ch] = section;
                    }
                }
            }
            section = audio->epsect[ch];
            if (section >= 3 && !((uint8_t)env[0] & 0x80)) {
                section = audio->epsect[ch] = 0;
                /* The default 0x45 tempo restores the starting pitch at
                 * each repeated envelope, using signed-byte step counts. */
                audio->epitch[ch] = (uint8_t)((int)audio->epitch[ch] -
                    env[1] * env[4] - env[2] * env[5] - env[3] * env[6]);
            }
            if (section < 3) {
                int8_t step = env[section + 1];
                uint8_t count = (uint8_t)env[section + 4];
                ++audio->ecount[ch];
                if (audio->ecount[ch] >= count) {
                    audio->ecount[ch] = 0;
                    audio->epsect[ch] = (uint8_t)(section + 1);
                }
                if (count) audio->epitch[ch] = (uint8_t)((int)audio->epitch[ch] + step);
            }
        }
        increment[ch] = (uint32_t)freqs[audio->epitch[ch]] << 13;
        /* Accepted fixed/envelope amplitudes keep this index in 0..127. */
        mix[ch] = (int16_t)multiply_high(0x4000, ampl[audio->elevel[ch]]);
    }
    taps = (uint8_t)(noises[audio->epitch[0] & 7] >> 3);
    if (audio->noise == 0xFFFF) audio->noise = 0;
    for (sample = 0; sample < 441; ++sample) {
        uint32_t index[4];
        int32_t mixed = 0;
        uint16_t encoded;
        for (ch = 0; ch < 4; ++ch) {
            audio->sacc[ch] += increment[ch];
            index[ch] = audio->sacc[ch] >> 19;
        }
        audio->noise >>= 1;
        audio->noise |= (uint16_t)(((audio->noise & taps) == taps ||
                                   (audio->noise & taps) == 0) ? 0x8000 : 0);
        index[0] = audio->noise;
        for (ch = 0; ch < 4; ++ch)
            mixed += multiply_high(audio->waves[index[ch]], mix[ch]);
        /* The default stereo mix is equal for both channels. The sum
         * remains -32768..32760, including the negative full-scale case. */
        encoded = (uint16_t)(mixed * 2);
        *pcm++ = (uint8_t)encoded;
        *pcm++ = (uint8_t)(encoded >> 8);
        *pcm++ = (uint8_t)encoded;
        *pcm++ = (uint8_t)(encoded >> 8);
    }
    *output = pcm;
}

static void block(struct cb_sdl_audio *audio) {
    uint8_t sync = note(audio, 0);
    uint8_t *output = audio->surplus;
    int tick;
    if (sync) (void)note(audio, syncs[sync]);
    for (tick = 0; tick < (DEFAULT_TEMPO & 0x3F); ++tick) tone(audio, &output);
    audio->surplus_offset = 0;
    audio->leftover = CB_SDL_AUDIO_BLOCK_BYTES;
}

static void render(struct cb_sdl_audio *audio, uint8_t *pcm, size_t bytes) {
    if (!audio->running) {
        memset(pcm, 0, bytes);
        return;
    }
    while (bytes) {
        size_t copy;
        if (!audio->leftover) block(audio);
        copy = bytes < audio->leftover ? bytes : audio->leftover;
        memcpy(pcm, audio->surplus + audio->surplus_offset, copy);
        audio->surplus_offset += copy;
        audio->leftover -= copy;
        pcm += copy;
        bytes -= copy;
    }
}

static void callback(void *context, Uint8 *stream, int length) {
    if (length > 0) render(context, stream, (size_t)length);
}

static int open_device(struct cb_sdl_audio *audio) {
    SDL_AudioSpec want, have;
    if (audio->offline || audio->device) return 0;
    if (!audio->initialized) {
        if (SDL_InitSubSystem(SDL_INIT_AUDIO) != 0)
            return device_error(audio, "Cannot initialize SDL audio");
        audio->initialized = 1;
    }
    SDL_zero(want);
    want.freq = CB_SDL_AUDIO_RATE;
    want.format = AUDIO_S16LSB;
    want.channels = CB_SDL_AUDIO_CHANNELS;
    want.samples = 1024;
    want.callback = callback;
    want.userdata = audio;
    audio->device = SDL_OpenAudioDevice(NULL, 0, &want, &have, 0);
    if (!audio->device) return device_error(audio, "Cannot open SDL audio device");
    if (have.freq != want.freq || have.format != want.format || have.channels != want.channels) {
        SDL_CloseAudioDevice(audio->device);
        audio->device = 0;
        return audio_error(audio, "SDL audio device did not preserve 44100 Hz stereo S16LE format");
    }
    /* SDL returns a paused device. The first accepted note is published
     * before it is unpaused, avoiding an initial empty callback race. */
    return 0;
}

struct cb_sdl_audio *cb_sdl_audio_create(int offline) {
    struct cb_sdl_audio *audio = calloc(1, sizeof *audio);
    int wave, sample, harmonic;
    if (!audio) {
        SDL_SetError("Cannot allocate CrispBASIC audio state");
        return NULL;
    }
    audio->offline = !!offline;
    for (wave = 0; wave < 8; ++wave) {
        for (sample = 0; sample < 8192; ++sample) {
            float sum = 0;
            for (harmonic = 0; harmonic < 9; ++harmonic)
                sum += harms[wave][harmonic] *
                    sinf((float)(harmonic + 1) * (float)sample * 0.00076699);
            audio->waves[wave * 8192 + sample] = (int16_t)(32767.0f * sum);
        }
    }
    return audio;
}

int cb_sdl_audio_request(struct cb_sdl_audio *audio, int32_t operation,
                        const int32_t *args, int32_t count,
                        int32_t result_count) {
    int expected = operation == 7 ? 4 : operation == 8 ? 14 : operation == 9 ? 0 : -1;
    if (!audio || expected < 0 || count != expected || result_count != 0 || (count && !args))
        return audio_error(audio, "Invalid SDL audio request shape");
    if (audio->removed)
        return audio_error(audio, "Owned SDL audio output device was removed");
    audio->error[0] = '\0';
    if (operation == 9) {
        cb_sdl_audio_quiet(audio);
        return 0;
    }
    if (operation == 8) {
        int slot, i;
        if (signed_byte(args[12]) < 0 || signed_byte(args[13]) < 0)
            return audio_error(audio, "ENVELOPE amplitude targets must narrow to 0..127");
        slot = (uint8_t)(uint32_t)args[0] & 15;
        if (audio->device) SDL_LockAudioDevice(audio->device);
        for (i = 0; i < 13; ++i) audio->envels[slot * 16 + i] = signed_byte(args[i + 1]);
        audio->envels[slot * 16 + 13] = 0;
        if (audio->device) SDL_UnlockAudioDevice(audio->device);
        return 0;
    } else {
        uint16_t channel = (uint16_t)(uint32_t)args[0];
        int8_t amplitude = signed_byte(args[1]);
        int ch = channel & 3;
        uint8_t write, next;
        int index, status = 0, newly_opened = !audio->device;
        if (channel & 0xE000) return 0;
        if (amplitude < -15)
            return audio_error(audio, "SOUND fixed amplitude must narrow to -15..0");
        if (open_device(audio)) return CB_SDL_AUDIO_ERROR;
        if (audio->device) SDL_LockAudioDevice(audio->device);
        if (channel & 0x00F0) audio->sndqw[ch] = audio->sndqr[ch];
        write = audio->sndqw[ch];
        next = (uint8_t)(write + SOUNDQE);
        if (next >= SOUNDQL) next = 0;
        if (next == audio->sndqr[ch]) {
            status = CB_SDL_AUDIO_PENDING;
        } else {
            index = ch * SOUNDQL + write;
            audio->soundq[index] = (uint8_t)(uint32_t)args[3];
            audio->soundq[index + 1] = (uint8_t)(uint32_t)args[2];
            audio->soundq[index + 2] = (uint8_t)amplitude;
            audio->soundq[index + 3] = (uint8_t)(channel >> 8);
            audio->sndqw[ch] = next;
            audio->running = 1;
        }
        if (audio->device) {
            SDL_UnlockAudioDevice(audio->device);
            if (newly_opened && status == 0) SDL_PauseAudioDevice(audio->device, 0);
        }
        return status;
    }
}

int cb_sdl_audio_render(struct cb_sdl_audio *audio, uint8_t *pcm, size_t bytes) {
    if (!audio || !audio->offline || (bytes && !pcm))
        return audio_error(audio, "PCM pull requires an offline audio instance and a valid buffer");
    if (bytes) render(audio, pcm, bytes);
    return 0;
}

int cb_sdl_audio_device_removed(struct cb_sdl_audio *audio, uint32_t device_id) {
    if (!audio || !audio->device || audio->device != device_id) return 0;
    cb_sdl_audio_quiet(audio);
    audio->removed = 1;
    (void)audio_error(audio, "Owned SDL audio output device was removed");
    return 1;
}

#ifdef CRISPBASIC_SDL_APP_TEST_HOOK
uint32_t cb_sdl_audio_device_for_test(const struct cb_sdl_audio *audio) {
    return audio ? audio->device : 0;
}
#endif

void cb_sdl_audio_quiet(struct cb_sdl_audio *audio) {
    if (!audio) return;
    if (audio->device) {
        /* Close waits for the callback to return before owned storage changes. */
        SDL_CloseAudioDevice(audio->device);
        audio->device = 0;
    }
    memset(audio->sndqr, 0, sizeof audio->sndqr);
    memset(audio->sndqw, 0, sizeof audio->sndqw);
    memset(audio->eenvel, 0, sizeof audio->eenvel);
    memset(audio->sacc, 0, sizeof audio->sacc);
    audio->leftover = audio->surplus_offset = 0;
    audio->running = 0;
}

void cb_sdl_audio_destroy(struct cb_sdl_audio *audio) {
    if (!audio) return;
    cb_sdl_audio_quiet(audio);
    if (audio->initialized) SDL_QuitSubSystem(SDL_INIT_AUDIO);
    free(audio);
}

const char *cb_sdl_audio_error(const struct cb_sdl_audio *audio) {
    return audio ? audio->error : SDL_GetError();
}
