#define REG32(address) (*(volatile unsigned long *)(address))
#define UART0_DR REG32(0x40034000u)
#define UART0_FR REG32(0x40034018u)
volatile unsigned long ticks;
__attribute__((noinline)) void bump(unsigned long by) { ticks += by; }
void systick_handler(void) {
    bump(1);
    ticks++;
}
extern const unsigned long vectors[];
__attribute__((noinline)) static void put_byte(unsigned char byte) {
    while (UART0_FR & (1u << 5)) {}
    UART0_DR = byte;
}
int main(void) {
    REG32(0x40014004u) = 2u;
    REG32(0x40034024u) = 813u;
    REG32(0x40034028u) = 51u;
    REG32(0x4003402cu) = 0x70u;
    REG32(0x40034030u) = 0x101u;
    REG32(0xe000ed08u) = (unsigned long)vectors;
    REG32(0xe000e014u) = 40u;
    REG32(0xe000e018u) = 0u;
    REG32(0xe000e010u) = 7u;
    unsigned long sum = 0;
    for (int i = 1; i <= 5; i++) {
        sum += i;
        put_byte('0' + i);
    }
    put_byte('\n');
    for (;;) {}
}
__attribute__((aligned(256))) const unsigned long vectors[16] = {
    0x20040000u, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, (unsigned long)systick_handler
};
