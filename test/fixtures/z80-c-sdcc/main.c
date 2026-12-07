volatile int total;
volatile int calls;
int square(int v) {
    int result = v * v;
    calls++;
    return result;
}
int main(void) {
    int i;
    total = 0;
    for (i = 1; i <= 3; i++) {
        total += square(i);
    }
    for (;;) {
    }
}
