// SPDX-License-Identifier: BSD-3-Clause
import {labwiredReplayFactory} from './crisplib-labwired-replay.mjs';

export const pico2ReplayFactory = bytes => labwiredReplayFactory(bytes, 'pico2');
