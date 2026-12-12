#include <bw_console.h>
static int square(int n) {
    return n * n;
}
int main(void) {
    int seed = -11;
    int total = seed;
    for (int i = 1; i <= 4; i++) {
        total += square(i);
    }
    bw_put_i32(total);
    bw_putc('\n');
    return total;
}
