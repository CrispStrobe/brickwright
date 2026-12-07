unsigned char total;
unsigned char square(unsigned char x) {
    return x * x;
}
void main(void) {
    unsigned char i;
    for (i = 1; i <= 3; i++) {
        total += square(i);
    }
    for (;;) {}
}
