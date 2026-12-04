// SPDX-License-Identifier: BSD-3-Clause
// Clock and entry setup for the LabWired qualification guest. The standard
// PyBadge SDK project retains its own startup and USB console.
#include <Arduino.h>

extern "C" {
uint32_t SystemCoreClock = 120000000;
void __libc_init_array();

void SystemInit() {
    SCB->VTOR = 0x4000;
    GCLK->GENCTRL[1].reg = GCLK_GENCTRL_SRC_DFLL | GCLK_GENCTRL_GENEN;
    MCLK->APBDMASK.reg |= MCLK_APBDMASK_SERCOM5;
}
}

int main() {
    if (SysTick_Config(SystemCoreClock / 1000)) {
        for (;;) {}
    }
    __libc_init_array();
    setup();
    for (;;) loop();
}
