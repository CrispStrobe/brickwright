#define REG32(address) (*(volatile unsigned long *)(address))
#define GPIO_CTRL(pin) REG32(0x40014004u + (pin) * 8u)
#define UART0_DR REG32(0x40034000u)
#define UART0_FR REG32(0x40034018u)
#define UART0_IBRD REG32(0x40034024u)
#define UART0_FBRD REG32(0x40034028u)
#define UART0_LCR_H REG32(0x4003402cu)
#define UART0_CR REG32(0x40034030u)
static void put_byte(unsigned char byte) {
    while (UART0_FR & (1u << 5)) {}
    UART0_DR = byte;
}
__attribute__((noinline)) static void put_digit(int value) {
    put_byte('0' + value);
    put_byte('\n');
}
int main(void) {
    GPIO_CTRL(0) = 2u;
    UART0_IBRD = 813u;
    UART0_FBRD = 51u;
    UART0_LCR_H = 0x70u;
    UART0_CR = 0x101u;
    for (int i = 1; i <= 3; i++) {
        put_digit(i);
    }
    for (;;) {}
}
