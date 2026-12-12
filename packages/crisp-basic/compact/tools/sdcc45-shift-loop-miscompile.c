unsigned long f(unsigned char n) {
    unsigned long mask = 0xFFFFFFFFUL;
    while (n >= 8) { mask <<= 8; n -= 8; }
    while (n) { mask <<= 1; n--; }
    return mask;
}
